package com.onclock420.android.logic

import com.onclock420.android.data.Filing

data class TaxBill(
    val federal: Double,
    val state: Double,
    val socialSecurity: Double,
    val medicare: Double,
    val total: Double,
)

object Tax {
    private data class Bracket(val cap: Double, val rate: Double)

    private val single = listOf(
        Bracket(12_400.0, 0.10),
        Bracket(50_400.0, 0.12),
        Bracket(105_700.0, 0.22),
        Bracket(201_775.0, 0.24),
        Bracket(256_225.0, 0.32),
        Bracket(640_600.0, 0.35),
        Bracket(Double.POSITIVE_INFINITY, 0.37),
    )
    private val married = listOf(
        Bracket(24_800.0, 0.10),
        Bracket(100_800.0, 0.12),
        Bracket(211_400.0, 0.22),
        Bracket(403_550.0, 0.24),
        Bracket(512_450.0, 0.32),
        Bracket(768_700.0, 0.35),
        Bracket(Double.POSITIVE_INFINITY, 0.37),
    )
    private val hoh = listOf(
        Bracket(17_700.0, 0.10),
        Bracket(67_450.0, 0.12),
        Bracket(105_700.0, 0.22),
        Bracket(201_750.0, 0.24),
        Bracket(256_200.0, 0.32),
        Bracket(640_600.0, 0.35),
        Bracket(Double.POSITIVE_INFINITY, 0.37),
    )

    private fun federalStd(filing: Filing) = when (filing) {
        Filing.single -> 16_100.0
        Filing.married -> 32_200.0
        Filing.hoh -> 24_150.0
    }

    private fun laStd(filing: Filing) = when (filing) {
        Filing.single -> 12_875.0
        Filing.married, Filing.hoh -> 25_750.0
    }

    private fun brackets(filing: Filing) = when (filing) {
        Filing.married -> married
        Filing.hoh -> hoh
        Filing.single -> single
    }

    private fun federalTax(taxable: Double, filing: Filing): Double {
        if (taxable <= 0) return 0.0
        var tax = 0.0
        var prev = 0.0
        for (bracket in brackets(filing)) {
            val slice = maxOf(0.0, minOf(taxable, bracket.cap) - prev)
            tax += slice * bracket.rate
            if (taxable <= bracket.cap) break
            prev = bracket.cap
        }
        return tax
    }

    fun taxOn(income: Double, filing: Filing): TaxBill {
        val wages = maxOf(0.0, income)
        val federal = federalTax(maxOf(0.0, wages - federalStd(filing)), filing)
        val state = maxOf(0.0, wages - laStd(filing)) * 0.03
        val socialSecurity = minOf(wages, 184_500.0) * 0.062
        val medicare = wages * 0.0145
        return TaxBill(federal, state, socialSecurity, medicare, federal + state + socialSecurity + medicare)
    }
}
