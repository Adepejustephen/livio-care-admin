import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { getRequest } from "@/api/axiosIntance";

interface ReportExport {
  report: string;
  format: string;
  params: Record<string, string>;
}

/** Downloads a report as a CSV or Excel file. */
export const useExportReport = () =>
  useMutation({
    mutationFn: async ({ report, format, params }: ReportExport) => {
      const { data } = await getRequest(`super-admin/reports/${report}/export/`, {
        params: { ...params, format },
        responseType: "blob",
        // The answer is a file, not JSON
        headers: { Accept: "*/*" },
      });
      const url = URL.createObjectURL(data);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${[report, ...Object.values(params)].join("-")}.${format}`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
    onError: (error) => {
      const status = (error as { response?: { status?: number } }).response?.status;
      toast.error(
        status === 403
          ? "Your role does not include exporting reports."
          : "Could not export the report. Please try again."
      );
    },
  });
