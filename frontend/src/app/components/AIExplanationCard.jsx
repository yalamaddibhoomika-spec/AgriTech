import { Sparkles } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { useTranslation } from "../../i18n/useTranslation";

export function AIExplanationCard() {
  const { t } = useTranslation();

  return (
    <Card className="shadow-lg border-green-200">
      <CardHeader>
        <CardTitle className="text-[#14532D] flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-[#16A34A]" />
          {t("whyThisCrop")}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="bg-[#F0FDF4] p-6 rounded-xl border border-green-100">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-[#16A34A] flex items-center justify-center flex-shrink-0 mt-1">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <p className="text-[#14532D] leading-relaxed">
              {t("aiExplanationText")}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>);

}