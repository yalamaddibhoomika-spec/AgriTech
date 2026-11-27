import { useState } from "react";
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Badge } from "./ui/badge";
import { ArrowRight, CheckCircle, AlertCircle, ArrowLeft, Leaf } from "lucide-react";
import { Button } from "./ui/button";

const crops = [
{ id: "wheat", name: "Wheat / गेहूं" },
{ id: "rice", name: "Rice / चावल" },
{ id: "cotton", name: "Cotton / कपास" },
{ id: "sugarcane", name: "Sugarcane / गन्ना" }];


const cropData = {
  wheat: {
    suitability: [
    { factor: "Soil Match", value: 92 },
    { factor: "Climate", value: 85 },
    { factor: "Water Need", value: 70 },
    { factor: "Market", value: 88 },
    { factor: "Profit", value: 80 }],

    profit: 45000,
    waterRequirement: "Medium",
    growthPeriod: "120-150 days",
    marketDemand: "High",
    advantages: [
    "Well-established market infrastructure",
    "Government MSP support available",
    "Suitable for your soil type"],

    considerations: [
    "Requires adequate irrigation in dry periods",
    "Pest management needed during flowering"]

  },
  rice: {
    suitability: [
    { factor: "Soil Match", value: 88 },
    { factor: "Climate", value: 95 },
    { factor: "Water Need", value: 95 },
    { factor: "Market", value: 90 },
    { factor: "Profit", value: 75 }],

    profit: 42000,
    waterRequirement: "High",
    growthPeriod: "90-120 days",
    marketDemand: "Very High",
    advantages: [
    "Excellent match for monsoon season",
    "High market demand",
    "Good MSP rates"],

    considerations: [
    "Requires continuous water supply",
    "Labor-intensive harvesting"]

  },
  cotton: {
    suitability: [
    { factor: "Soil Match", value: 75 },
    { factor: "Climate", value: 80 },
    { factor: "Water Need", value: 65 },
    { factor: "Market", value: 85 },
    { factor: "Profit", value: 90 }],

    profit: 52000,
    waterRequirement: "Medium",
    growthPeriod: "150-180 days",
    marketDemand: "High",
    advantages: [
    "High profit margins",
    "Good export opportunities",
    "Longer shelf life for raw cotton"],

    considerations: [
    "Susceptible to bollworm attacks",
    "Longer growth period",
    "Market price volatility"]

  },
  sugarcane: {
    suitability: [
    { factor: "Soil Match", value: 85 },
    { factor: "Climate", value: 90 },
    { factor: "Water Need", value: 85 },
    { factor: "Market", value: 80 },
    { factor: "Profit", value: 88 }],

    profit: 65000,
    waterRequirement: "High",
    growthPeriod: "12-18 months",
    marketDemand: "Medium",
    advantages: [
    "Highest profit potential",
    "Guaranteed purchase by sugar mills",
    "Long-term crop (ratoon benefit)"],

    considerations: [
    "Very long growth period",
    "High water requirement",
    "Heavy labor for harvesting"]

  }
};

export function CropComparisonScreen({ onNavigate }) {
  const [crop1, setCrop1] = useState("wheat");
  const [crop2, setCrop2] = useState("rice");

  const profitComparison = [
  {
    metric: "Est. Profit",
    [crops.find((c) => c.id === crop1)?.name || "Crop 1"]: cropData[crop1].profit,
    [crops.find((c) => c.id === crop2)?.name || "Crop 2"]: cropData[crop2].profit
  }];


  return (
    <div className="min-h-screen bg-[#F0FDF4]">
      {/* Header */}
      <header className="bg-gradient-to-r from-[#16A34A] to-[#14532D] text-white shadow-lg">
        <div className="max-w-[1600px] mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-3 mb-1">
                <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center">
                  <Leaf className="w-6 h-6 text-[#16A34A]" />
                </div>
                <h1 className="text-2xl">Crop Comparison Tool</h1>
              </div>
              <p className="text-green-100 text-sm ml-[52px]">Compare different crops to make informed decisions</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onNavigate("dashboard")}
              className="text-white hover:bg-white/10">
              
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dashboard
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-[1600px] mx-auto px-6 py-8 space-y-6">
        {/* Crop Selection */}
        <Card className="shadow-lg border-green-200">
          <CardHeader>
            <CardTitle className="text-[#14532D]">Select Crops to Compare</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4 flex-wrap">
              <div className="flex-1 min-w-[200px]">
                <Select value={crop1} onValueChange={setCrop1}>
                  <SelectTrigger className="border-green-200">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {crops.map((crop) =>
                    <SelectItem key={crop.id} value={crop.id} disabled={crop.id === crop2}>
                        {crop.name}
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>
              
              <ArrowRight className="w-6 h-6 text-[#16A34A]" />
              
              <div className="flex-1 min-w-[200px]">
                <Select value={crop2} onValueChange={setCrop2}>
                  <SelectTrigger className="border-green-200">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {crops.map((crop) =>
                    <SelectItem key={crop.id} value={crop.id} disabled={crop.id === crop1}>
                        {crop.name}
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Comparison Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Crop 1 Details */}
          <Card className="shadow-lg border-green-200 bg-gradient-to-br from-[#F0FDF4] to-white">
            <CardHeader className="bg-[#16A34A] text-white">
              <CardTitle>{crops.find((c) => c.id === crop1)?.name}</CardTitle>
            </CardHeader>
            <CardContent className="pt-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white p-4 rounded-lg border border-green-100">
                  <p className="text-sm text-[#14532D]/70">Est. Profit</p>
                  <p className="text-2xl text-[#16A34A]">₹{cropData[crop1].profit.toLocaleString('en-IN')}</p>
                </div>
                <div className="bg-white p-4 rounded-lg border border-green-100">
                  <p className="text-sm text-[#14532D]/70">Water Need</p>
                  <Badge variant="outline" className="mt-1">{cropData[crop1].waterRequirement}</Badge>
                </div>
                <div className="bg-white p-4 rounded-lg border border-green-100">
                  <p className="text-sm text-[#14532D]/70">Growth Period</p>
                  <p className="text-sm text-[#14532D] mt-1">{cropData[crop1].growthPeriod}</p>
                </div>
                <div className="bg-white p-4 rounded-lg border border-green-100">
                  <p className="text-sm text-[#14532D]/70">Market Demand</p>
                  <Badge className="mt-1 bg-[#16A34A]">{cropData[crop1].marketDemand}</Badge>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-sm text-[#16A34A]">Advantages:</h4>
                {cropData[crop1].advantages.map((adv, i) =>
                <div key={i} className="flex items-start gap-2 text-sm">
                    <CheckCircle className="w-4 h-4 text-[#16A34A] flex-shrink-0 mt-0.5" />
                    <span className="text-[#14532D]">{adv}</span>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <h4 className="text-sm text-amber-600">Considerations:</h4>
                {cropData[crop1].considerations.map((cons, i) =>
                <div key={i} className="flex items-start gap-2 text-sm">
                    <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                    <span className="text-[#14532D]">{cons}</span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Crop 2 Details */}
          <Card className="shadow-lg border-green-200 bg-gradient-to-br from-[#F0FDF4] to-white">
            <CardHeader className="bg-[#14532D] text-white">
              <CardTitle>{crops.find((c) => c.id === crop2)?.name}</CardTitle>
            </CardHeader>
            <CardContent className="pt-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white p-4 rounded-lg border border-green-100">
                  <p className="text-sm text-[#14532D]/70">Est. Profit</p>
                  <p className="text-2xl text-[#16A34A]">₹{cropData[crop2].profit.toLocaleString('en-IN')}</p>
                </div>
                <div className="bg-white p-4 rounded-lg border border-green-100">
                  <p className="text-sm text-[#14532D]/70">Water Need</p>
                  <Badge variant="outline" className="mt-1">{cropData[crop2].waterRequirement}</Badge>
                </div>
                <div className="bg-white p-4 rounded-lg border border-green-100">
                  <p className="text-sm text-[#14532D]/70">Growth Period</p>
                  <p className="text-sm text-[#14532D] mt-1">{cropData[crop2].growthPeriod}</p>
                </div>
                <div className="bg-white p-4 rounded-lg border border-green-100">
                  <p className="text-sm text-[#14532D]/70">Market Demand</p>
                  <Badge className="mt-1 bg-[#16A34A]">{cropData[crop2].marketDemand}</Badge>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-sm text-[#16A34A]">Advantages:</h4>
                {cropData[crop2].advantages.map((adv, i) =>
                <div key={i} className="flex items-start gap-2 text-sm">
                    <CheckCircle className="w-4 h-4 text-[#16A34A] flex-shrink-0 mt-0.5" />
                    <span className="text-[#14532D]">{adv}</span>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <h4 className="text-sm text-amber-600">Considerations:</h4>
                {cropData[crop2].considerations.map((cons, i) =>
                <div key={i} className="flex items-start gap-2 text-sm">
                    <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                    <span className="text-[#14532D]">{cons}</span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Visual Comparison Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Suitability Radar Chart */}
          <Card className="shadow-lg border-green-200">
            <CardHeader>
              <CardTitle className="text-[#14532D]">Suitability Comparison</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={350}>
                <RadarChart data={cropData[crop1].suitability.map((item, index) => ({
                  factor: item.factor,
                  [crops.find((c) => c.id === crop1)?.name || "Crop 1"]: item.value,
                  [crops.find((c) => c.id === crop2)?.name || "Crop 2"]: cropData[crop2].suitability[index].value
                }))}>
                  <PolarGrid stroke="#d1d5db" />
                  <PolarAngleAxis dataKey="factor" tick={{ fill: "#14532D", fontSize: 12 }} />
                  <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fill: "#14532D" }} />
                  <Radar name={crops.find((c) => c.id === crop1)?.name} dataKey={crops.find((c) => c.id === crop1)?.name || "Crop 1"} stroke="#16A34A" fill="#16A34A" fillOpacity={0.3} />
                  <Radar name={crops.find((c) => c.id === crop2)?.name} dataKey={crops.find((c) => c.id === crop2)?.name || "Crop 2"} stroke="#14532D" fill="#14532D" fillOpacity={0.3} />
                  <Legend />
                </RadarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Profit vs Weather Suitability */}
          <Card className="shadow-lg border-green-200">
            <CardHeader>
              <CardTitle className="text-[#14532D]">Profit Comparison</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={350}>
                <BarChart data={profitComparison}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="metric" tick={{ fill: "#14532D" }} fontSize={12} />
                  <YAxis tick={{ fill: "#14532D" }} fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#F0FDF4",
                      border: "1px solid #16A34A",
                      borderRadius: "8px"
                    }}
                    formatter={(value) => `₹${value.toLocaleString('en-IN')}`} />
                  
                  <Legend />
                  <Bar dataKey={crops.find((c) => c.id === crop1)?.name || "Crop 1"} fill="#16A34A" radius={[8, 8, 0, 0]} />
                  <Bar dataKey={crops.find((c) => c.id === crop2)?.name || "Crop 2"} fill="#14532D" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>);

}