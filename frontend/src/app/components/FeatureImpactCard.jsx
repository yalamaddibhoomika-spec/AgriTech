import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { TrendingUp } from "lucide-react";
import { useLanguage } from "./LanguageProvider";







const featureData = [
{ key: "feature_soil", impact: 0.35 },
{ key: "feature_season", impact: 0.28 },
{ key: "feature_temperature", impact: 0.15 },
{ key: "feature_humidity", impact: 0.12 },
{ key: "feature_rainfall", impact: 0.07 },
{ key: "feature_wind_speed", impact: 0.03 }];


export function FeatureImpactCard() {
  const { t } = useLanguage();

  const chartData = featureData.map((item) => ({
    feature: t[item.key],
    impact: item.impact * 100
  }));

  return (
    <Card className="shadow-lg border-green-200">
      <CardHeader>
        <CardTitle className="text-[#14532D] flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-[#16A34A]" />
          {t.featureImpact}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-[#14532D]/70 mb-4">{t.featureImpactDescription}</p>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={chartData} layout="vertical" margin={{ left: 10, right: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis type="number" domain={[0, 40]} tick={{ fill: "#14532D" }} fontSize={12} />
            <YAxis dataKey="feature" type="category" tick={{ fill: "#14532D" }} fontSize={12} width={80} />
            <Tooltip
              contentStyle={{
                backgroundColor: "#F0FDF4",
                border: "1px solid #16A34A",
                borderRadius: "8px"
              }}
              formatter={(value) => [`${value.toFixed(1)}%`, t.impact]} />
            
            <Bar dataKey="impact" radius={[0, 8, 8, 0]}>
              {chartData.map((entry, index) =>
              <Cell key={`cell-${index}`} fill="#16A34A" />
              )}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>);

}