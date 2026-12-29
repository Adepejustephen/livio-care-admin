import { baseReducer } from "@/store";
import axios, {
  AxiosError,
  AxiosRequestConfig,
  InternalAxiosRequestConfig,
} from "axios";



const axiosInstance = axios.create({
  baseURL: "https://api.livioca.com/api",
  headers: {
    "Content-Type": "application/json",
    "Accept": "application/json",
  },
});

axiosInstance.interceptors.request.use(
  (config) => {
    const { token } = baseReducer.getState();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

declare module "axios" {
  export interface AxiosRequestConfig {
    /** Automatic requests the user did not make. These never end the session. */
    background?: boolean;
  }
}

type RetriableConfig = InternalAxiosRequestConfig & { _retried?: boolean };

const bearer = (token: string | null) => `Bearer ${token}`;

// One refresh at a time: parallel 401s share the same request.
let refreshing: Promise<string | null> | null = null;

/**
 * Exchanges the refresh token for a new access token. Resolves to null when the
 * server rejects the refresh token. Network and server errors are thrown, so a
 * blip never signs the user out.
 */
const refreshAccessToken = (): Promise<string | null> => {
  refreshing ??= (async () => {
    const { refresh } = baseReducer.getState();
    if (!refresh) return null;
    try {
      const res = await noAuthAxiosInstance.post("auth/token/refresh/", { refresh });
      const access: string | undefined = res.data?.access ?? res.data?.data?.access;
      if (!access || baseReducer.getState().refresh !== refresh) return null;
      baseReducer.getState().setToken(access);
      return access;
    } catch (error) {
      const status = (error as AxiosError).response?.status;
      if (status === 400 || status === 401 || status === 403) return null;
      throw error;
    }
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
};

axiosInstance.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const config = error.config as RetriableConfig | undefined;
    const sentAuth = config?.headers?.Authorization;

    // A 401 only says something about the session if the request carried a token.
    // If a freshly refreshed token is also refused, the endpoint is off limits to
    // this user, which is that request's error and not a reason to sign out.
    if (error.response?.status !== 401 || !config || !sentAuth || config._retried) {
      return Promise.reject(error);
    }

    const current = baseReducer.getState().token;
    if (!current) return Promise.reject(error);

    let token: string | null;
    try {
      // Another request may already have refreshed the token
      token = sentAuth === bearer(current) ? await refreshAccessToken() : current;
    } catch {
      return Promise.reject(error);
    }
    if (!token) {
      // Leave a newer session alone if the user signed in again meanwhile
      if (!config.background && baseReducer.getState().token === current) {
        baseReducer.getState().setReset();
      }
      return Promise.reject(error);
    }

    config._retried = true;
    return axiosInstance(config);
  }
);

export const getAxiosInstance = () => {
  return axiosInstance;
};

const noAuthAxiosInstance = axios.create({
  baseURL: "https://api.livioca.com/api",
  headers: {
    "Content-Type": "application/json",
    "Accept": "application/json",
  },
});

export const getNoAuthAxiosInstance = () => {
  return noAuthAxiosInstance;
};

export const getRequest = async (url: string,  config?: AxiosRequestConfig) => {
  const res = await getAxiosInstance().get(`${url}`, config);
  return res;
};

export const noAuthGetRequest = async (url: string, config?: AxiosRequestConfig) => {
  const res = await getNoAuthAxiosInstance().get(url, config);
  return res;
};

export const postRequest = async <T extends unknown = unknown>(
  url: string,
  payload: T,
  config?: AxiosRequestConfig
) => {

 
  const res = await getAxiosInstance().post(url, payload, config);
  return res;
};
export const noAuthPostRequest = async <T extends unknown = unknown>(
  url: string,
  payload: T,
  config?: AxiosRequestConfig
) => {

 
  const res = await getNoAuthAxiosInstance().post(url, payload, config);
  return res;
};

export const patchRequest = async <T extends unknown = unknown>(
  url: string,
  payload: T,
  config?: AxiosRequestConfig
) => {
  const res = await getAxiosInstance().patch(`${url}`, payload, config);
  return res;
};

export const putRequest = async <T extends unknown = unknown>(
  url: string,
  payload: T,
  config?: AxiosRequestConfig
) => {
  console.log(payload);
  const res = await getAxiosInstance().put(`${url}`, payload, config);
  return res;
  // re
};

export const deleteRequest = async <T extends unknown = unknown>(
  url: string,
  payload: T
) => {
  const res = await getAxiosInstance().delete(`${url}`, { data: payload });
  return res;
};
