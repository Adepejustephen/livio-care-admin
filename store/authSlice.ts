import { create } from "zustand";
import { combine } from "zustand/middleware";
import {
  createSelectorHooks,
  ZustandHookSelectors,
  createSelectorFunctions,
  ZustandFuncSelectors
} from "auto-zustand-selectors-hook";




/** What an authenticator app needs to add the account. Shown once, never stored. */
export interface AuthenticatorSetup {
  secret: string;
  uri: string;
}

/** A login waiting for its code. The password is needed to restart it once it expires. */
export interface PendingLogin {
  email: string;
  password: string;
  challengeId: string;
  expiresAt: number;
  /** Set until the account has a confirmed authenticator app. */
  setup: AuthenticatorSetup | null;
}

type InitialState = {
  user: User | null;
  email: string;
  login: PendingLogin | null;
  token: string | null;
  /** False until the stored session has been checked after a page load. */
  ready: boolean;
  authorities: string[];
};

type Actions = {
  setReset: () => void;
  setUser: (user: InitialState["user"]) => void;
  setEmail: (user: InitialState["email"]) => void;
  setLogin: (login: InitialState["login"]) => void;
  setToken: (user: InitialState["token"]) => void;
  setSession: (user: User, token: string) => void;
  setReady: (ready: boolean) => void;
  setAuthorities: (user: InitialState["authorities"]) => void;

};

const initialState: InitialState = {
  user: null,
  email: "",
  login: null,
  token: null,
  ready: false,
  authorities: [],
};

const reducer = combine(initialState, (set) => ({
  setUser: (user: InitialState["user"]) => set({ user }),
  setEmail: (email: InitialState["email"]) => set({ email }),
  setLogin: (login: InitialState["login"]) => set({ login }),
  setToken: (token: InitialState["token"]) => set({ token }),
  setSession: (user: User, token: string) =>
    set({ user, token, email: "", login: null }),
  setReady: (ready: boolean) => set({ ready }),
  setAuthorities: (authorities: InitialState["authorities"]) => {
    set({ authorities });
  },
  setReset: () => {
    set(({ ready }) => ({ ...initialState, ready }));
  }
}));

type Selectors = InitialState & Actions;

// Held in memory only. Tokens and personal details must never reach localStorage:
// the refresh token stays in an HttpOnly cookie, see app/api/session.
export const baseReducer = create(reducer);

export const {
  useUser,
  useEmail,
  useLogin,
  useSetLogin,
  useSetUser,
  useSetEmail,
  useToken,
  useReady,
  useSetToken,
  useAuthorities,
  useSetReset,
  useSetAuthorities,

} = createSelectorHooks(baseReducer) as typeof baseReducer &
ZustandHookSelectors<Selectors>;

export const authSlice = createSelectorFunctions(baseReducer) as typeof baseReducer & ZustandFuncSelectors<Selectors>;
