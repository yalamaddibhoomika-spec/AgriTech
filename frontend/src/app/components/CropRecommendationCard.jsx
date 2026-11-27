import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { useTranslation } from "../../i18n/useTranslation";
import { getCropMeta } from "../utils/cropMeta";

export function CropRecommendationCard({ rotation }) {
  const { t, translateCompound, translateCropDescription } = useTranslation();

  const rotationData = rotation || [];

 const rotationList = Array.isArray(rotationData)
  ? rotationData.flatMap(item =>
      String(item)
        .split("→")
        .map(i => i.trim())
        .filter(Boolean)
    )
  : String(rotationData)
      .split("→")
      .map(item => item.trim())
      .filter(Boolean);
  if (rotationList.length === 0) {
    return <p>{t("no_data")}</p>;
  }

  return (
    <Card className="shadow-lg border-green-200 bg-gradient-to-br from-[#F0FDF4] to-white">
      <CardHeader>
        <CardTitle className="text-[#14532D] flex items-center gap-2">
          🌱 {t("crop_rotation")}
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-8">

        {/* 🔥 FLOWCHART (FIXED) */}
        <div className="bg-gray-50 rounded-2xl p-6 border flex items-center justify-center gap-8 flex-wrap">

          {rotationList.map((crop, index) => {
            const meta = getCropMeta(crop);

            return (
              <div key={index} className="flex items-center gap-6">

                {/* CIRCLE */}
                <div className="flex flex-col items-center">

                  <div
                    className="w-20 h-20 rounded-full flex items-center justify-center shadow-md"
                    style={{ backgroundColor: meta.color }}
                  >
                    <span className="text-3xl">{meta.icon}</span>
                  </div>

                  <p className="mt-2 text-sm font-medium text-gray-700">
                    {translateCompound(crop)}
                  </p>

                </div>

                {/* ARROW */}
                {index < rotationList.length - 1 && (
                  <span className="text-2xl text-gray-400">⇄</span>
                )}

              </div>
            );
          })}

        </div>

        {/* DETAILS CARDS */}
        <div className="space-y-4">
          {rotationList.map((crop, index) => {
            const meta = getCropMeta(crop);

            return (
              <div
                key={index}
                className="p-4 rounded-xl shadow-sm flex items-start gap-3"
                style={{ backgroundColor: meta.lightColor }}
              >
                <div className="text-xl">{meta.icon}</div>

                <div>
                  <h3 className="font-semibold text-[#14532D]">
                    {translateCompound(crop)}
                  </h3>

                  <p className="text-sm text-gray-600">
                    {translateCropDescription(crop)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

      </CardContent>
    </Card>
  );
}