"use client";
import FinancialAlerts from "@/components/dashboard/FinancialAlerts";

import { generateFinancialAlerts } from "@/lib/alerts/generateFinancialAlerts";

import BudgetSummary from "@/components/dashboard/BudgetSummary";
import GoalSummary from "@/components/dashboard/GoalSummary";

import QuickActions from "@/components/dashboard/QuickActions";

import { useBudgets } from "@/hooks/useBudgets";
import { useGoals } from "@/hooks/useGoals";

import { calculateBudgetSummary } from "@/lib/budget/calculateBudgetSummary";
import { calculateGoalsSummary } from "@/lib/goals/calculateGoalsSummary";

import Header from "@/components/layout/Header";
import Sidebar from "@/components/layout/sidebar";
import StatCard from "@/components/dashboard/StatCard";
import {
  Wallet,
  Landmark,
  TrendingUp,
  ShieldCheck,
  Brain,
  WalletCards,
  Target,
} from "lucide-react";
import { useState } from "react";
import TransactionModal from "@/components/dashboard/TransactionModal";
import TransactionList from "@/components/transactions/TransactionList";
import FinanceChart from "@/components/dashboard/FinanceChart";
import {useTransactions} from "@/hooks/useTransactions";
import { formatCurrency } from "@/lib/format";
import {useStatistics} from "@/hooks/useStatistics";
import CategoryBreakdown from "@/components/dashboard/CategoryBreakdown";
import MonthlySummary from "@/components/dashboard/MonthlySummary";
import Link from "next/link";

import { calculateIncome } from "@/lib/analytics/calculateIncome";
import { calculateExpense } from "@/lib/analytics/calculateExpense";
import { calculateCashFlow } from "@/lib/analytics/calculateCashFlow";
import { calculateSavingRate } from "@/lib/analytics/calculateSavingRate";
import { calculateLargestExpense } from "@/lib/analytics/calculateLargestExpense";
import { calculateExpenseByCategory } from "@/lib/analytics/calculateExpenseByCategory";
import { calculateFinancialHealth } from "@/lib/analytics/calculateFinancialHealth";
import { calculateInsight } from "@/lib/analytics/calculateInsight";

import { useAssets } from "@/hooks/useAssets";
import { useExchangeRates } from "@/hooks/useExchangeRates";
import { convertTransactionsToIDR } from "@/lib/currency/convertTransactionsToIDR";

export default function Home() {
  const { totalAssetValue } = useAssets();
  const [isOpen, setIsOpen] = useState(false);
  const {
    transactions,
    setTransactions,
    mounted,
  } = useTransactions();

  const { rates } = useExchangeRates();

  const transactionsInIDR =
      convertTransactionsToIDR(
          transactions,
          rates
      );

  const {
    budgets,
  } = useBudgets();

  const {
    goals,
  } = useGoals();

  const income =
    calculateIncome(transactionsInIDR);

  const expense =
    calculateExpense(transactionsInIDR);

  const cashFlow =
    calculateCashFlow(
      income,
      expense
    );

  const savingRate =
    calculateSavingRate(
      income,
      expense
    );

  const largestExpense =
    calculateLargestExpense(
      transactionsInIDR
    );

  const expenseByCategory =
    calculateExpenseByCategory(
      transactionsInIDR
    );

  const financialHealth =
    calculateFinancialHealth(
      savingRate
    );

  const insight =
    calculateInsight(
      savingRate,
      largestExpense
        ? largestExpense.category
        : "Unknown"
    );

  const budgetSummary =
    calculateBudgetSummary(
      budgets,
      transactionsInIDR
    );

  const goalsSummary =
    calculateGoalsSummary(
      goals
    );

  const {
    cash,
    totalIncome,
    totalExpense,
    totalTransactions,
    incomeCount,
    expenseCount,
    highestIncome,
    highestExpense,
  } = useStatistics(transactions);

  const [search, setSearch] = useState("");

  const [filter, setFilter] = useState<
    "All" | "Income" | "Expense"
  >("All");

  const [sortBy, setSortBy] = useState<
    "Newest" | "Oldest" | "Highest" | "Lowest"
  >("Newest");

  const [dateFilter, setDateFilter] = useState<
    "All" |
    "Today" |
    "Week" |
    "Month" |
    "Year"
  >("All");
  
  const deleteTransaction = (id: number) => {
    if (transactions.find(t => t.id === id)?.type === "Investment") { window.alert("Linked asset purchase cannot be deleted independently."); return; }
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this transaction?"
    );

    if (!confirmDelete) return;
    setTransactions(
      transactions.filter(
        (transaction) => transaction.id !== id
      )
    );
  };
  const filteredTransactions =
    transactions.filter((transaction) => {

      const matchSearch =
        transaction.category
          .toLowerCase()
          .includes(search.toLowerCase());

      const matchFilter =
        filter === "All" ||
        transaction.type === filter;

      return matchSearch && matchFilter;

    });
  const [editingId, setEditingId] = useState<number | null>(null);

    const sortedTransactions = [...filteredTransactions];
    sortedTransactions.sort((a, b) => {

      switch (sortBy) {

        case "Newest":
          return (
            new Date(b.date).getTime() -
            new Date(a.date).getTime()
          );

        case "Oldest":
          return (
            new Date(a.date).getTime() -
            new Date(b.date).getTime()
          );

        case "Highest":
          return b.amount - a.amount;

        case "Lowest":
          return a.amount - b.amount;

        default:
          return 0;
      }

    });

    const recentTransactions =
      sortedTransactions.slice(0, 5);

    const alerts =
      generateFinancialAlerts(
        budgets,
        goals,
        transactions,
        savingRate
      );

  if (!mounted) return null;

  return (
    <main className="flex min-h-screen bg-neutral-950">

      <Sidebar />

      <div className="flex flex-1 flex-col">

        <Header 
          alerts={alerts}
        />

        <section className="flex-1 p-8">

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">

            <StatCard
              title="Net Worth"
              value={formatCurrency(cash + totalAssetValue)}
              change="Cash + assets (no liabilities)"
              icon={WalletCards}
            />

            <StatCard
              title="Cash"
              value={formatCurrency(cash)}
              change="Net transaction balance"
              icon={Landmark}
            />

            <StatCard
              title="Income"
              value={formatCurrency(totalIncome)}
              change="+"
              icon={TrendingUp}
            />

            <StatCard
              title="Expense"
              value={formatCurrency(totalExpense)}
              change="-"
              icon={Wallet}
            />

            <StatCard
              title="Financial Health"
              value={`${financialHealth.score}/100`}
              change={financialHealth.label}
              icon={ShieldCheck}
            />

            <StatCard
              title="Largest Expense"
              value={
                largestExpense
                  ? formatCurrency(largestExpense.amount)
                  : "-"
              }
              change={
                largestExpense
                  ? largestExpense.category
                  : "No Expense"
              }
              icon={Wallet}
            />

            <StatCard
              title="Smart Insight"
              value={insight.status}
              change={insight.message}
              icon={Brain}
            />

            <StatCard
              title="Budget Remaining"
              value={formatCurrency(
                budgetSummary.remaining
              )}
              change={
                budgetSummary.exceededCount > 0
                  ? `${budgetSummary.exceededCount} exceeded`
                  : "On track"
              }
              icon={WalletCards}
            />

            <StatCard
              title="Goals Progress"
              value={`${goalsSummary.progress.toFixed(1)}%`}
              change={
                `${goalsSummary.completedGoals}/${goalsSummary.totalGoals} completed`
              }
              icon={Target}
            />

            <div
              className="
                rounded-2xl
                border
                border-neutral-800
                bg-neutral-900
                p-6
                md:col-span-4
                transition-all
                duration-300
                hover:-translate-y-1
                hover:border-neutral-700
              "
            >             
              <h2 className="text-xl font-bold">
                Overview
              </h2>

              <div className="mt-5 grid grid-cols-3 gap-6">
                <div>
                  <p className="text-sm text-neutral-500">
                    Transactions
                  </p>

                  <p className="text-2xl font-bold">
                    {totalTransactions}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-neutral-500">
                    Income
                  </p>

                  <p className="text-2xl font-bold text-green-400">
                    {incomeCount}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-neutral-500">
                    Expense
                  </p>

                  <p className="text-2xl font-bold text-red-400">
                    {expenseCount}
                  </p>

                  <div>
                    <p className="text-sm text-neutral-500">
                      Highest Income
                    </p>

                    <p className="text-xl font-bold text-green-400">
                      {formatCurrency(highestIncome)}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm text-neutral-500">
                      Highest Expense
                    </p>

                    <p className="text-xl font-bold text-red-400">
                      {formatCurrency(highestExpense)}
                    </p>
                  </div>

                </div>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-2 md:col-span-4">              
              <FinanceChart
                income={income}
                expense={expense}
              />

              <MonthlySummary
                income={income}
                expense={expense}
              />

              <BudgetSummary
                budgets={budgets}
                transactions={transactions}
              />

              <GoalSummary
                goals={goals}
              />

              <FinancialAlerts alerts={alerts} />

              <QuickActions />

              <CategoryBreakdown
                transactions={transactions}
              />

              <TransactionList
                transactions={recentTransactions}
                deleteTransaction={deleteTransaction}
                setEditingId={setEditingId}
                setIsOpen={setIsOpen}
                search={search}
                setSearch={setSearch}
                filter={filter}
                setFilter={setFilter}
                sortBy={sortBy}
                setSortBy={setSortBy}
                dateFilter={dateFilter}
                setDateFilter={setDateFilter}
              />

              <div className="mt-4 flex justify-end">

                <Link
                  href="/transactions"
                  className="
                    text-sm
                    font-semibold
                    text-emerald-400
                    transition
                    hover:text-emerald-300
                  "
                >
                  View All →
                </Link>

              </div>

            </div>

            <button
              onClick={() => setIsOpen(true)}
              className="
              mt-8 
              rounded-xl 
              bg-emerald-500 
              px-6 
              py-3 
              font-semibold 
              text-black 
              transition-all 
              hover:bg-emerald-400
              hover:scale-105
              active:scale-95
              shadow-lg
              shadow-emerald-500/20"
              >
              + Add Transaction
            </button>
              <TransactionModal
                isOpen={isOpen}
                setIsOpen={setIsOpen}
                transactions={transactions}
                setTransactions={setTransactions}
                editingId={editingId}
                setEditingId={setEditingId}  
            />
          </div>

        </section>

      </div>

    </main>
  );
}
