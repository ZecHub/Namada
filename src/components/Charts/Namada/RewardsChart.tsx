// components/RewardChart.tsx
"use client";

import { CardTitle } from "../../UI/shadcn/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../UI/shadcn/select";

import { DATA_URL } from "../../lib/chart/data-url";
import { useChartTabActive } from "../Tabs";
import { pollSequentially } from "../../../lib/polling";
import {
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  TimeScale,
  Title,
  Tooltip,
} from "chart.js";
import "chartjs-adapter-date-fns";
import { format, parse } from "date-fns";
import { RefObject, useEffect, useState } from "react";
import { Line } from "react-chartjs-2";
import AccessibleChartTable from "../AccessibleChartTable";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  TimeScale,
);

interface RewardData {
  Date: string;
  Staked_Ratio: string;
  Annual_Staking_Rewards_Ratio: string;
  Inflation_Rate: string;
}

interface RewardChartProps {
  exportRef: RefObject<HTMLDivElement | null>;
}

const RewardChart = (props: RewardChartProps) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [namadaRewards, setNamadaRewards] = useState<RewardData[]>([]);
  const isActive = useChartTabActive();
  const [timeRange, setTimeRange] = useState<"7d" | "30d" | "90d" | "all">(
    "90d",
  );

  useEffect(() => {
    if (!isActive) return;
    const fetchRewards = async (signal: AbortSignal) => {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch(DATA_URL.namadaRewardUrl, { signal });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data: RewardData[] = await response.json();

        if (!Array.isArray(data)) {
          throw new Error("Invalid data format");
        }

        setNamadaRewards(data);
      } catch (err) {
        if (signal.aborted) return;
        console.error("Fetch error:", err);
        setError(
          err instanceof Error ? err.message : "Failed to load reward data",
        );
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    };

    return pollSequentially(fetchRewards, 300000);
  }, [isActive]);

  // Filter relative to the newest snapshot in the dataset. The JSON is an
  // archive and may lag behind today, so comparing it with the current clock
  // makes valid 7d/30d ranges appear empty.
  const filteredData = (() => {
    if (timeRange === "all") return namadaRewards;

    const days = timeRange === "7d" ? 7 : timeRange === "30d" ? 30 : 90;
    const latestDate = namadaRewards.reduce((latest, item) => {
      const itemDate = parse(item.Date, "MM/dd/yyyy", new Date());
      return itemDate > latest ? itemDate : latest;
    }, new Date(0));
    const cutoffDate = new Date(latestDate);
    cutoffDate.setDate(cutoffDate.getDate() - days);

    return namadaRewards.filter((item) => {
      const itemDate = parse(item.Date, "MM/dd/yyyy", new Date());
      return itemDate >= cutoffDate;
    });
  })();

  // Process data for chart
  const chartData = {
    labels: filteredData.map((item) =>
      parse(item.Date, "MM/dd/yyyy", new Date()),
    ),
    datasets: [
      {
        label: "Staked Ratio (%)",
        data: filteredData.map((item) => parseFloat(item.Staked_Ratio) * 100),
        borderColor: "rgb(75, 192, 192)",
        backgroundColor: "rgba(75, 192, 192, 0.2)",
        yAxisID: "y",
        tension: 0.1,
      },
      {
        label: "Annual Staking Rewards (%)",
        data: filteredData.map(
          (item) => parseFloat(item.Annual_Staking_Rewards_Ratio) * 100,
        ),
        borderColor: "rgb(54, 162, 235)",
        backgroundColor: "rgba(54, 162, 235, 0.2)",
        yAxisID: "y1",
      },
      {
        label: "Inflation Rate (%)",
        data: filteredData.map((item) => parseFloat(item.Inflation_Rate) * 100),
        borderColor: "rgb(255, 99, 132)",
        backgroundColor: "rgba(255, 99, 132, 0.2)",
        yAxisID: "y1",
      },
    ],
  };

  // Define allowed Chart.js time units
  // type TimeUnit =
  //   | false
  //   | "millisecond"
  //   | "second"
  //   | "minute"
  //   | "hour"
  //   | "day"
  //   | "week"
  //   | "month"
  //   | "quarter"
  //   | "year"
  //   | undefined;

  // const getTimeUnit = (range: typeof timeRange): TimeUnit => {
  //   if (range === "7d" || range === "30d" || range === "90d") return "day";
  //   if (range === "all") return "month";
  //   return "day";
  // };

  const options: any = {
    responsive: true,
    interaction: {
      mode: "index" as const,
      intersect: false,
    },
    maintainAspectRatio: false,
    scales: {
      x: {
        type: "time" as const,
        time: {
          parser: "MM/dd/yyyy",
          tooltipFormat: "MMM dd, yyyy",
          unit: timeRange === "7d" ? "day" : "month",
        },
        title: {
          display: true,
          text: "Date",
          color: "#aeb8c7",
        },
        ticks: { color: "#aeb8c7" },
        grid: { color: "#344256" },
      },
      y: {
        type: "linear" as const,
        display: true,
        position: "right" as const,
        title: {
          display: true,
          text: "Staked Ratio (%)",
          color: "#aeb8c7",
        },
        ticks: { color: "#aeb8c7" },
        grid: { color: "#344256" },
        min: 20,
        max: 50,
      },
      y1: {
        type: "linear" as const,
        display: true,
        position: "left" as const,
        title: {
          display: true,
          text: "Inflation Rate & Rewards (%)",
          color: "#aeb8c7",
        },
        ticks: { color: "#aeb8c7" },
        min: 0,
        max: 20,
        grid: {
          drawOnChartArea: false,
        },
      },
    },
    plugins: {
      title: {
        display: true,
        text: "Staking Economics Dashboard",
        color: "#f6f8fb",
      },
      legend: {
        labels: { color: "#dce5f2" },
      },
      tooltip: {
        backgroundColor: "#172337",
        borderColor: "#40516a",
        borderWidth: 1,
        titleColor: "#f6f8fb",
        bodyColor: "#dce5f2",
        callbacks: {
          label: function (context: any) {
            let label = context.dataset.label || "";
            if (label) {
              label += ": ";
            }
            label += context.parsed.y.toFixed(2) + "%";
            return label;
          },
          afterLabel: function (context: any) {
            const date = format(new Date(context.label), "PP");
            return `Date: ${date}`;
          },
        },
      },
    },
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded p-4 text-red-700">
        <p>Error loading reward data:</p>
        <p className="font-medium">{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="mt-2 px-3 py-1 bg-red-100 hover:bg-red-200 rounded"
        >
          Retry
        </button>
      </div>
    );
  }

  if (namadaRewards.length === 0) {
    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded p-4 text-yellow-700">
        No reward data available
      </div>
    );
  }

  return (
      <div
        ref={props.exportRef}
      className="source-reward-chart bg-white dark:bg-slate-900 px-4 py-6 imd:px-6 rounded-lg shadow-sm border border-gray-200 dark:border-slate-700"
      style={{ width: "100%" }}
    >
      <div className="flex flex-col items-start gap-4 mb-12 lg:flex-row lg:items-center lg:gap-6">
        <CardTitle className="flex-1 text-xl">
          Staked Ratio / Annual Rewards / Inflation
        </CardTitle>
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium">Filter by Days:</label>
          <Select
            value={timeRange}
            onValueChange={(value) => {
              setTimeRange(value as any);
            }}
          >
            <SelectTrigger className="w-48 border dark:border-slate-700">
              <SelectValue placeholder="All Tokens" />
            </SelectTrigger>
            <SelectContent className="source-chart-select-content border dark:border-slate-700">
              <SelectItem value="all">All Tokens</SelectItem>
              {[
                { label: "Last 7 days", value: "7d" },
                { label: "Last 30 days", value: "30d" },
                { label: "Last 90 days", value: "90d" },
              ].map((token) => (
                <SelectItem
                  key={token.value}
                  value={token.value}
                  className="hover:cursor-pointer bg-slate-50 dark:bg-slate-800 flex justify-center items-center"
                >
                  {token.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="w-full" style={{ height: "480px", position: "relative" }}>
        <Line
          data={chartData}
          options={options}
          role="img"
          aria-label={`Namada staking rewards, staked ratio, and inflation chart. ${filteredData.length} data points for the selected ${timeRange} range.`}
          fallbackContent={<span>Chart of Namada staking rewards, staked ratio, and inflation over time.</span>}
        />
      </div>
      <AccessibleChartTable
        caption={`Namada staking metrics for the selected ${timeRange} range`}
        headers={["Date", "Staked ratio", "Annual staking rewards", "Inflation rate"]}
        rows={filteredData.map((item) => [
          item.Date,
          `${(Number(item.Staked_Ratio) * 100).toFixed(2)}%`,
          `${(Number(item.Annual_Staking_Rewards_Ratio) * 100).toFixed(2)}%`,
          `${(Number(item.Inflation_Rate) * 100).toFixed(2)}%`,
        ])}
      />
      {/* <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-blue-50 dark:bg-slate-800 p-4 rounded-lg">
          <h3 className="font-semibold text-blue-800">Current Staked Ratio</h3>
          <p className="text-2xl font-bold">
            {(
              parseFloat(
                namadaRewards[namadaRewards.length - 1]?.Staked_Ratio || "0"
              ) * 100
            ).toFixed(2)}
            %
          </p>
          <p className="text-sm text-gray-500 dark:text-white">
            {format(
              parse(
                namadaRewards[namadaRewards.length - 1]?.Date || "",
                "MM/dd/yyyy",
                new Date()
              ),
              "PP"
            )}
          </p>
        </div>
        <div className="bg-green-50 dark:bg-slate-800 p-4 rounded-lg">
          <h3 className="font-semibold text-green-800">
            Current Annual Rewards
          </h3>
          <p className="text-2xl font-bold">
            {parseFloat(
              namadaRewards[namadaRewards.length - 1]
                ?.Annual_Staking_Rewards_Ratio || "0"
            ) * 100}
            %
          </p>
        </div>
        <div className="bg-purple-50 dark:bg-slate-800 p-4 rounded-lg">
          <h3 className="font-semibold text-purple-800">Current Inflation</h3>
          <p className="text-2xl font-bold">
            {(
              parseFloat(
                namadaRewards[namadaRewards.length - 1]?.Inflation_Rate || "0"
              ) * 100
            ).toFixed(6)}
            %
          </p>
        </div>
      </div> */}

      <div className="flex justify-center gap-6 text-sm my-6 text-slate-600 dark:text-slate-300">
        {[namadaRewards[namadaRewards.length - 1]].map((id, index) => (
          <div
            key={id.Date.toString()}
            className="flex items-center space-x-4 flex-wrap gap-8"
          >
            <div key={index} className="flex items-center space-x-1">
              <span
                className="w-3 h-3 inline-block rounded-sm"
                style={{
                  background: `rgb(75, 192, 192)`,
                }}
              />
              <p>
                {" "}
                Staked Ratio -{" "}
                {(
                  parseFloat(
                    namadaRewards[namadaRewards.length - 1]?.Staked_Ratio ||
                      "0",
                  ) * 100
                ).toFixed(2)}
                %{" "}
                <span className="text-xs text-slate-400">
                  (
                  {format(
                    parse(
                      namadaRewards[namadaRewards.length - 1]?.Date || "",
                      "MM/dd/yyyy",
                      new Date(),
                    ),
                    "PP",
                  )}
                  )
                </span>
              </p>
            </div>
            <div className="flex items-center space-x-1">
              <span
                className="w-3 h-3 inline-block rounded-sm"
                style={{
                  background: `rgb(54, 162, 235)`,
                }}
              />
              <p>
                {" "}
                Annual Rewards -{" "}
                {(
                  parseFloat(
                    namadaRewards[namadaRewards.length - 1]
                      ?.Annual_Staking_Rewards_Ratio || "0",
                  ) * 100
                ).toFixed(3)}
                %
              </p>
            </div>
            <div className="flex items-center space-x-1">
              <span
                className="w-3 h-3 inline-block rounded-sm"
                style={{
                  background: `rgb(255, 99, 132)`,
                }}
              />
              <p>
                Inflation -{" "}
                {(
                  parseFloat(
                    namadaRewards[namadaRewards.length - 1]?.Inflation_Rate ||
                      "0",
                  ) * 100
                ).toFixed(4)}
                %
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default RewardChart;
