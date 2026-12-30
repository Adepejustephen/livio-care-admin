import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { getRequest } from "@/api/axiosIntance";

interface ExportFile {
  url: string;
  /** File name without its extension. */
  name: string;
  format: string;
  params?: Record<string, string>;
}

/** Downloads an export as a CSV or Excel file. */
export const useExportFile = () =>
  useMutation({
    mutationFn: async ({ url, name, format, params }: ExportFile) => {
      const { data } = await getRequest(url, {
        params: { ...params, format },
        responseType: "blob",
        // The answer is a file, not JSON
        headers: { Accept: "*/*" },
      });
      const href = URL.createObjectURL(data);
      const link = document.createElement("a");
      link.href = href;
      link.download = `${[name, ...Object.values(params ?? {})].join("-")}.${format}`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(href), 1000);
    },
    onError: (error) => {
      const status = (error as { response?: { status?: number } }).response?.status;
      toast.error(
        status === 403
          ? "Your role does not include this export."
          : "Could not export the file. Please try again."
      );
    },
  });
