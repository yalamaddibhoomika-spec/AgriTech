import { IndianRupee } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { useTranslation } from "../../i18n/useTranslation";

export function ProfitCard({ amount, marketData }) {
  const { t } = useTranslation();

  if (!marketData) {
    return <p>{t("noData")}</p>;
  }

  return (
    <Card className="shadow-lg border-green-200 bg-gradient-to-br from-[#F0FDF4] to-white">
      <CardHeader>
        <CardTitle className="text-[#14532D] flex items-center gap-2">
          <IndianRupee className="w-5 h-5 text-[#16A34A]" />
          {t("profitEstimation")}
        </CardTitle>
      </CardHeader>
      <CardContent className="text-center">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-[#16A34A]/10 mb-4">
          <IndianRupee className="w-10 h-10 text-[#16A34A]" />
        </div>
        <p className="text-5xl text-[#16A34A] mb-2">₹{Number(amount || 0).toLocaleString('en-IN')}</p>
        <p className="text-sm text-[#14532D]/70">{t("profitSubtext")}</p>
      </CardContent>
    </Card>);

}