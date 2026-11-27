import { CheckCircle, AlertCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { useLanguage } from "./LanguageProvider";







const limeFactors = [
{
  key: "lime_factor_soil_retention",
  isPositive: true
},
{
  key: "lime_factor_weather_alignment",
  isPositive: true
},
{
  key: "lime_factor_market_support",
  isPositive: true
},
{
  key: "lime_factor_drip_irrigation",
  isPositive: false
}];


export function LIMEExplanationCard() {
  const { t } = useLanguage();

  const positiveFactors = limeFactors.filter((f) => f.isPositive);
  const considerations = limeFactors.filter((f) => !f.isPositive);

  return (
    <Card className="shadow-lg border-green-200">
      <CardHeader>
        <CardTitle className="text-[#14532D] flex items-center gap-2">
          <CheckCircle className="w-5 h-5 text-[#16A34A]" />
          {t("whyThisCrop")}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div>
          <h4 className="text-[#16A34A] mb-3 flex items-center gap-2">
            <CheckCircle className="w-4 h-4" />
            {t("limePositive")}
          </h4>
          <div className="space-y-2">
            {positiveFactors.map((factor, index) =>
            <div key={index} className="flex items-start gap-2 bg-green-50 p-3 rounded-lg border border-green-100">
                <CheckCircle className="w-4 h-4 text-[#16A34A] flex-shrink-0 mt-0.5" />
                <p className="text-sm text-[#14532D]">
                  {t[factor.key]}
                </p>
              </div>
            )}
          </div>
        </div>
        
        <div>
          <h4 className="text-amber-600 mb-3 flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            {t("limeNegative")}
          </h4>
          <div className="space-y-2">
            {considerations.map((factor, index) =>
            <div key={index} className="flex items-start gap-2 bg-amber-50 p-3 rounded-lg border border-amber-100">
                <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-[#14532D]">
                  {t[factor.key]}
                </p>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>);

}