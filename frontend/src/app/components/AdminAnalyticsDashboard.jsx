import { useState } from "react";
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { TrendingUp, Users, Sprout, Calendar, ArrowLeft, Leaf } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { Button } from "./ui/button";

const totalPredictionsData = [
{ month: "Jan", predictions: 450 },
{ month: "Feb", predictions: 520 },
{ month: "Mar", predictions: 680 },
{ month: "Apr", predictions: 750 },
{ month: "May", predictions: 890 },
{ month: "Jun", predictions: 920 }];


const topCropsData = [
{ name: "Wheat", value: 320, color: "#16A34A" },
{ name: "Rice", value: 280, color: "#4ADE80" },
{ name: "Cotton", value: 180, color: "#86EFAC" },
{ name: "Sugarcane", value: 140, color: "#BBF7D0" }];


const seasonalTrendsData = [
{ season: "Rabi", wheat: 450, rice: 120, cotton: 80 },
{ season: "Kharif", wheat: 150, rice: 520, cotton: 350 },
{ season: "Zaid", wheat: 80, rice: 200, cotton: 180 }];


export function AdminAnalyticsDashboard({ onNavigate }) {
  const [selectedPeriod, setSelectedPeriod] = useState("month");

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
                <h1 className="text-2xl">Admin Analytics Dashboard</h1>
              </div>
              <p className="text-green-100 text-sm ml-[52px]">Monitor system performance and user insights</p>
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
        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="shadow-lg border-green-200">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-[#14532D]/70">Total Predictions</p>
                  <p className="text-3xl text-[#16A34A]">4,210</p>
                </div>
                <div className="w-12 h-12 bg-[#F0FDF4] rounded-full flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-[#16A34A]" />
                </div>
              </div>
              <p className="text-xs text-green-600 mt-2">+12% from last month</p>
            </CardContent>
          </Card>

          <Card className="shadow-lg border-green-200">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-[#14532D]/70">Active Users</p>
                  <p className="text-3xl text-[#16A34A]">1,845</p>
                </div>
                <div className="w-12 h-12 bg-[#F0FDF4] rounded-full flex items-center justify-center">
                  <Users className="w-6 h-6 text-[#16A34A]" />
                </div>
              </div>
              <p className="text-xs text-green-600 mt-2">+8% from last month</p>
            </CardContent>
          </Card>

          <Card className="shadow-lg border-green-200">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-[#14532D]/70">Crops Recommended</p>
                  <p className="text-3xl text-[#16A34A]">28</p>
                </div>
                <div className="w-12 h-12 bg-[#F0FDF4] rounded-full flex items-center justify-center">
                  <Sprout className="w-6 h-6 text-[#16A34A]" />
                </div>
              </div>
              <p className="text-xs text-green-600 mt-2">Across all seasons</p>
            </CardContent>
          </Card>

          <Card className="shadow-lg border-green-200">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-[#14532D]/70">Avg. Confidence</p>
                  <p className="text-3xl text-[#16A34A]">89%</p>
                </div>
                <div className="w-12 h-12 bg-[#F0FDF4] rounded-full flex items-center justify-center">
                  <Calendar className="w-6 h-6 text-[#16A34A]" />
                </div>
              </div>
              <p className="text-xs text-green-600 mt-2">Model accuracy</p>
            </CardContent>
          </Card>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Predictions Over Time */}
          <Card className="shadow-lg border-green-200">
            <CardHeader>
              <CardTitle className="text-[#14532D]">Predictions Over Time</CardTitle>
            </CardHeader>
            <CardContent>
              <Tabs value={selectedPeriod} onValueChange={setSelectedPeriod}>
                <TabsList className="mb-4">
                  <TabsTrigger value="week">Week</TabsTrigger>
                  <TabsTrigger value="month">Month</TabsTrigger>
                  <TabsTrigger value="year">Year</TabsTrigger>
                </TabsList>
                <TabsContent value="month">
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={totalPredictionsData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="month" tick={{ fill: "#14532D" }} fontSize={12} />
                      <YAxis tick={{ fill: "#14532D" }} fontSize={12} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#F0FDF4",
                          border: "1px solid #16A34A",
                          borderRadius: "8px"
                        }} />
                      
                      <Line type="monotone" dataKey="predictions" stroke="#16A34A" strokeWidth={3} dot={{ fill: "#16A34A", r: 5 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          {/* Most Recommended Crops */}
          <Card className="shadow-lg border-green-200">
            <CardHeader>
              <CardTitle className="text-[#14532D]">Most Recommended Crops</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={topCropsData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={(entry) => entry.name}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value">
                    
                    {topCropsData.map((entry, index) =>
                    <Cell key={`cell-${index}`} fill={entry.color} />
                    )}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#F0FDF4",
                      border: "1px solid #16A34A",
                      borderRadius: "8px"
                    }} />
                  
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Seasonal Trends */}
        <Card className="shadow-lg border-green-200">
          <CardHeader>
            <CardTitle className="text-[#14532D]">Seasonal Trends</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={350}>
              <BarChart data={seasonalTrendsData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="season" tick={{ fill: "#14532D" }} fontSize={12} />
                <YAxis tick={{ fill: "#14532D" }} fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#F0FDF4",
                    border: "1px solid #16A34A",
                    borderRadius: "8px"
                  }} />
                
                <Legend />
                <Bar dataKey="wheat" fill="#16A34A" radius={[8, 8, 0, 0]} />
                <Bar dataKey="rice" fill="#4ADE80" radius={[8, 8, 0, 0]} />
                <Bar dataKey="cotton" fill="#86EFAC" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </main>
    </div>);

}