"use client";

import { LoadingText } from "@/components/ui/loading-text";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Check, Plus, Trash2 } from "lucide-react";
import CreateInvoice from "@/components/billing/createInvoice";
import Invoices from "@/components/billing/invoices";
import Transactions from "@/components/billing/transactions";
import { CreateSubscription } from "@/components/subscription/createSubscription";
import { EditSubscription } from "@/components/subscription/editSubscription";
import useCustomQuery from "@/hooks/useCustomQuery";
import useMutate from "@/hooks/useMutate";
import { useCan } from "@/hooks/useCan";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getApiErrorMessage } from "@/lib/apiError";
import { formatMoney, getTotalPages, humanize } from "@/lib/superAdmin";
import type { Paginated, Plan } from "@/interfaces/super-admin";
import { Pagination } from "@/components/ui/pagination";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

const featureText = (value?: string) => {
  if (value === undefined || value === "" || value === "false") return "—";
  return value === "true" ? "Included" : humanize(value);
};

export default function SubscriptionsPage() {
  const [isCreatePlanOpen, setIsCreatePlanOpen] = useState(false);
  const [isCreateInvoiceOpen, setIsCreateInvoiceOpen] = useState(false);
  const [isEditPlanOpen, setIsEditPlanOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);
  const [activeTab, setActiveTab] = useState("plans");
  const [planToDelete, setPlanToDelete] = useState<Plan | null>(null);

  const queryClient = useQueryClient();
  const can = useCan();
  const canManagePlans = can("manage_plans");
  const canManageBilling = can("manage_billing");

  const [planPage, setPlanPage] = useState(1);

  const { data: plansData, isLoading, isError: plansError } = useCustomQuery<Paginated<Plan>>(
    { url: "billing/plans/", config: { params: { page: planPage } } },
    { queryKey: ["billing/plans/", "list", planPage] }
  );
  const plans = plansData?.results ?? [];
  const planPages = getTotalPages(plansData, planPage);

  // Every feature on any visible plan, for the comparison table
  const featureNames = [
    ...new Set(plans.flatMap((plan) => plan.features.map((f) => f.feature_name))),
  ];

  const { mutateAsync: deletePlan, isPending: isDeleting } = useMutate({
    url: "billing/plans/:id/delete/",
    type: "delete",
  });

  const handleEditPlan = (plan: Plan) => {
    setSelectedPlan(plan);
    setIsEditPlanOpen(true);
  };

  const confirmDeletePlan = async () => {
    if (!planToDelete) return;

    try {
      await deletePlan(undefined, { id: planToDelete.id });
      toast.success("Plan deleted successfully");
      queryClient.invalidateQueries({ queryKey: ["billing/plans/"] });
      setPlanToDelete(null);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Failed to delete plan. Please try again."));
    }
  };

  return (
    <div className="p-4 md:p-6 space-y-8 md:px-12  min-h-screen">
      <Tabs defaultValue="plans" className="w-full" onValueChange={setActiveTab}>
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 border-b">
          <TabsList className="bg-transparent h-auto p-0 justify-start w-auto rounded-none">
            <TabsTrigger
              value="plans"
              className="border-0 rounded-none data-[state=active]:border-b-2  data-[state=active]:border-[#590054] data-[state=active]:text-[#590054] data-[state=active]:shadow-none px-4 py-3 text-base font-bold text-gray-500 "
            >
              Plans
            </TabsTrigger>
            {canManageBilling && (
              <>
                <TabsTrigger
                  value="invoices"
                  className="border-0 rounded-none data-[state=active]:border-b-2  data-[state=active]:border-[#590054] data-[state=active]:text-[#590054] data-[state=active]:shadow-none px-4 py-3 text-base font-bold text-gray-500 "
                >
                  Invoices
                </TabsTrigger>
                <TabsTrigger
                  value="transactions"
                  className="border-0 rounded-none data-[state=active]:border-b-2  data-[state=active]:border-[#590054] data-[state=active]:text-[#590054] data-[state=active]:shadow-none px-4 py-3 text-base font-bold text-gray-500 "
                >
                  Transactions
                </TabsTrigger>
              </>
            )}
          </TabsList>
          {(activeTab === "invoices" || (activeTab === "plans" && canManagePlans)) && (
            <div className="pb-2 md:pb-0">
              <Button
                className="bg-[#590054] hover:bg-[#590054]/90 text-white rounded-md px-6"
                onClick={() =>
                  activeTab === "plans" ? setIsCreatePlanOpen(true) : setIsCreateInvoiceOpen(true)
                }
              >
                <Plus className="w-4 h-4 mr-2" />
                {activeTab === "plans" ? "Create Plan" : "Create Invoice"}
              </Button>
            </div>
          )}
        </div>

        <TabsContent value="plans" className="space-y-12">
          {isLoading ? (
             <div className="flex justify-center items-center h-64">
               <LoadingText className="text-sm text-gray-500">Loading plans...</LoadingText>
             </div>
          ) : plansError ? (
            <p className="py-16 text-center text-sm text-red-500">
              Could not load plans. Please try again.
            </p>
          ) : plans.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center border-2 border-dashed border-gray-200 rounded-xl bg-gray-50/50">
              <div className="bg-white p-4 rounded-full mb-4 shadow-sm border border-gray-100">
                <Plus className="w-8 h-8 text-[#590054]" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">No Subscription Plans</h3>
              {canManagePlans && (
                <>
                  <p className="text-gray-500 max-w-sm mb-8">
                    You haven&apos;t created any subscription plans yet. Get started by creating your first plan.
                  </p>
                  <Button 
                    className="bg-[#590054] hover:bg-[#590054]/90 text-white rounded-md px-6"
                    onClick={() => setIsCreatePlanOpen(true)}
                  >
                    Create Plan
                  </Button>
                </>
              )}
            </div>
          ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {plans.map((plan) => (
              <Card key={plan.id} className="p-8 border border-gray-200 shadow-none rounded-[24px] flex flex-col items-center text-center relative">
                {canManagePlans && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="absolute top-4 right-4 text-gray-400 hover:text-red-500 hover:bg-red-50"
                    onClick={() => setPlanToDelete(plan)}
                  >
                    <Trash2 className="w-5 h-5" />
                  </Button>
                )}
                <h3 className="text-lg font-bold text-gray-900 mb-2">{humanize(plan.name)}</h3>
                <div className="flex items-baseline mb-4">
                  <span className="text-4xl font-bold text-[#590054]">{formatMoney(plan.price)}</span>
                  <span className="text-gray-500 ml-1 text-sm">
                    {plan.billing_interval === "monthly" ? "/month" : "/year"}
                  </span>
                </div>
                {plan.description && (
                  <p className="text-sm text-gray-500 whitespace-pre-line break-words w-full">
                    {plan.description}
                  </p>
                )}

                <ul className="space-y-4 w-full mt-6 mb-8 text-left pl-4">
                  {plan.features.map((feature, i) => (
                    <li key={i} className="flex items-center gap-3">
                      <span className="shrink-0 w-6 h-6 rounded-full bg-purple-50 flex items-center justify-center">
                        <Check className="w-4 h-34 text-[#590054]" />
                      </span>
                      <span className="text-gray-900 text-[16px] font-medium">
                        {humanize(feature.feature_name)}: {featureText(feature.feature_value)}
                      </span>
                    </li>
                  ))}
                </ul>
                
                {canManagePlans && (
                  <Button 
                    variant="outline" 
                    className="w-full border-[#590054] text-[#590054] hover:bg-purple-50 mt-auto py-5 font-bold my-10"
                    onClick={() => handleEditPlan(plan)}
                  > 
                    Edit plan
                  </Button>
                )}
              </Card>
            ))}
          </div>
          )}

          {planPages > 1 && (
            <Pagination currentPage={planPage} totalPages={planPages} onPageChange={setPlanPage} />
          )}

          {featureNames.length > 0 && (
            <div className="border rounded-xl p-8 bg-white">
              <h3 className="text-lg font-bold mb-8 text-gray-900">Plan Comparison</h3>
              <div className="w-full overflow-x-auto">
                <table className="w-full min-w-[600px] text-sm text-left text-gray-900">
                  <thead>
                    <tr className="border-b">
                      <th className="pb-4 pr-4 font-bold">Feature</th>
                      {plans.map((plan) => (
                        <th key={plan.id} className="pb-4 pr-4 font-medium">
                          {humanize(plan.name)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {featureNames.map((name) => (
                      <tr key={name} className="border-b border-gray-100 last:border-0">
                        <td className="py-4 pr-4 font-medium">{humanize(name)}</td>
                        {plans.map((plan) => (
                          <td key={plan.id} className="py-4 pr-4">
                            {featureText(
                              plan.features.find((f) => f.feature_name === name)?.feature_value
                            )}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </TabsContent>

        <TabsContent value="invoices">
          <Invoices />
        </TabsContent>

        <TabsContent value="transactions">
          <Transactions />
        </TabsContent>
      </Tabs>

      <CreateSubscription
        open={isCreatePlanOpen}
        onOpenChange={setIsCreatePlanOpen}
      />

      {isCreateInvoiceOpen && <CreateInvoice onClose={() => setIsCreateInvoiceOpen(false)} />}

      <EditSubscription
        open={isEditPlanOpen}
        onOpenChange={setIsEditPlanOpen}
        plan={selectedPlan}
      />

      <ConfirmDialog
        open={!!planToDelete}
        onClose={() => setPlanToDelete(null)}
        onConfirm={confirmDeletePlan}
        title="Are you sure?"
        description={`This will permanently delete the plan "${planToDelete?.name ?? ""}". This action cannot be undone.`}
        confirmLabel="Delete"
        loadingText="Deleting..."
        isPending={isDeleting}
      />
    </div>
  );
}
