import { useEffect, useState } from "react";
import { useTransactions } from "./useTransactions";
import { useExchangeRates } from "./useExchangeRates";
import { Account } from "@/types/account";
import { calculateAccountBalances } from "@/lib/accounts/calculateAccountBalances";
import { CurrencyCode } from "@/types/currency";

export function useAccounts() {
  const [accounts, setAccounts] = useState<Account[]>([]);

    const {
        transactions,
        mounted: transactionsMounted,
    } = useTransactions();

    const { rates } = useExchangeRates();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);

    const stored =
      localStorage.getItem("accounts");

    if (stored) {
      const parsed: Account[] = JSON.parse(stored);

      const migrated = parsed.map((account) => ({
        ...account,
        currency: account.currency ?? "IDR",
      }));

      setAccounts(migrated);
    } else {
      setAccounts([
        {
          id: 1,
          name: "Cash",
          type: "Cash",
          balance: 0,
          currency: "IDR",
          color: "#10B981",
        },
      ]);
    }
  }, []);

    useEffect(() => {
        if (!mounted || !transactionsMounted) return;

        setAccounts((previousAccounts) =>
            calculateAccountBalances(
                previousAccounts,
                transactions,
                rates
            )
        );
    }, [transactions, rates, mounted, transactionsMounted]);

  useEffect(() => {
    if (!mounted) return;

    localStorage.setItem(
      "accounts",
      JSON.stringify(accounts)
    );
  }, [accounts, mounted]);

  return {
    accounts,
    setAccounts,
    mounted,
  };
}