import { CloudRain, Thermometer, Droplets, Wind } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { useLanguage } from "./LanguageProvider";

const formatMetric = (value, suffix = "") => {
  if (value === null || value === undefined || value === "") {
    return "--";
  }

  return `${value}${suffix}`;
};

export function WeatherCard({ data = null }) {
  const { t } = useLanguage();
  const weather = data || {};
  const hasWeatherData = [weather.temperature, weather.humidity, weather.rainfall, weather.windSpeed].some(
    (value) => value !== null && value !== undefined && value !== ""
  );

  if (!hasWeatherData) {
    return (
      <Card className="shadow-lg border-green-200">
        <CardHeader>
          <CardTitle className="text-[#14532D] flex items-center gap-2">
            <CloudRain className="w-5 h-5 text-[#16A34A]" />
            {t.weatherInfo}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-xl border border-dashed border-green-200 bg-[#F0FDF4] p-5 text-sm text-[#14532D]/70">
            {t("no_data")}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-lg border-green-200">
      <CardHeader>
        <CardTitle className="text-[#14532D] flex items-center gap-2">
          <CloudRain className="w-5 h-5 text-[#16A34A]" />
          {t.weatherInfo}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-[#F0FDF4] p-4 rounded-xl border border-green-100">
            <div className="flex items-center gap-2 mb-2">
              <Thermometer className="w-5 h-5 text-orange-500" />
              <span className="text-sm text-[#14532D]">{t.temperature}</span>
            </div>
            <p className="text-2xl text-[#16A34A]">{formatMetric(weather.temperature, "°C")}</p>
          </div>

          <div className="bg-[#F0FDF4] p-4 rounded-xl border border-green-100">
            <div className="flex items-center gap-2 mb-2">
              <Droplets className="w-5 h-5 text-blue-500" />
              <span className="text-sm text-[#14532D]">{t.humidity}</span>
            </div>
            <p className="text-2xl text-[#16A34A]">{formatMetric(weather.humidity, "%")}</p>
          </div>

          <div className="bg-[#F0FDF4] p-4 rounded-xl border border-green-100">
            <div className="flex items-center gap-2 mb-2">
              <CloudRain className="w-5 h-5 text-blue-600" />
              <span className="text-sm text-[#14532D]">{t.rainfall}</span>
            </div>
            <p className="text-2xl text-[#16A34A]">{formatMetric(weather.rainfall, " mm")}</p>
          </div>

          <div className="bg-[#F0FDF4] p-4 rounded-xl border border-green-100">
            <div className="flex items-center gap-2 mb-2">
              <Wind className="w-5 h-5 text-gray-500" />
              <span className="text-sm text-[#14532D]">{t.windSpeed}</span>
            </div>
            <p className="text-2xl text-[#16A34A]">{formatMetric(weather.windSpeed, " km/h")}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
