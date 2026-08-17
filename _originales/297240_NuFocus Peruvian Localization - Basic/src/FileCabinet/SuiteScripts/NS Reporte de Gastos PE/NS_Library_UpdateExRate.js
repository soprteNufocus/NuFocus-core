/**
 * @NApiVersion 2.x
 * @NModuleScope Public
 */

define(['N'],

    function (N) {

        var Search = N.search;
        var Record = N.record;
        var Log = N.log;


        var EXPENSE_REPORT_RECORD = {
            fields: {
                "subsidiary": 'subsidiary',
                "baseCurrency": "basecurrency",
                "currrency": 'expensereportcurrency',
                "exrate": 'expensereportexchangerate'
            },
            expenses: {
                'currency': 'currency',
                'exrate': 'exchangerate',
                'customRate': 'custcol_ns_pe_exchan_rate'
            }
        }

        function isFeatureEnable(subsidiary) {
            Log.debug('Subsidiary.Feature', subsidiary);
            if (subsidiary) {
                var FEATURE_OTROS = 7;
                var featureSearch = Search.create({
                    type: 'customrecord_ns_features',
                    filters: [
                        ['isinactive', 'is', 'F'],
                        'AND',
                        ['internalid', 'anyof', FEATURE_OTROS],
                        'AND',
                        ['custrecord_ns_feature_subsidiary', 'anyof', subsidiary]
                    ]
                }).run().getRange(0, 1);

                if (featureSearch.length > 0) {
                    return true;
                }
                return false;
            }
            return false;
        }


        function updateExpenseLinePE(newRecord) {
            try {

                if (isFeatureEnable(newRecord.getValue('subsidiary'))) {
                    function updateExpenseLine(pos, field, value) {
                        newRecord.setSublistValue({
                            sublistId: 'expense',
                            fieldId: field,
                            value: value,
                            line: pos
                        });
                    }

                    function getExpenseLine(pos, field) {
                        return newRecord.getSublistValue({
                            sublistId: 'expense',
                            fieldId: field,
                            line: pos
                        });
                    }

                    var subsidiary = newRecord.getValue(EXPENSE_REPORT_RECORD.fields.subsidiary);
                    var baseCurrency = newRecord.getValue(EXPENSE_REPORT_RECORD.fields.baseCurrency);
                    var transactionCurrency = newRecord.getValue(EXPENSE_REPORT_RECORD.fields.currrency);
                    var transactionExRate = newRecord.getValue(EXPENSE_REPORT_RECORD.fields.exrate);

                    var isBaseCurrency = baseCurrency == transactionCurrency ? true : false;

                    Log.debug('Base Currency | Transaction Currency', baseCurrency + " | " + transactionCurrency);

                    var totalExpensesLines = newRecord.getLineCount('expense');

                    for (var i = 0; i < totalExpensesLines; i++) {
                        var lineCurrency = getExpenseLine(i, EXPENSE_REPORT_RECORD.expenses.currency);
                        Log.debug('Line Currency', i + " | " + lineCurrency);
                        var lineExRate = getExpenseLine(i, EXPENSE_REPORT_RECORD.expenses.exrate);
                        Log.debug('Line Rate', i + " | " + lineExRate);
                        if (isBaseCurrency) {
                            updateExpenseLine(i, EXPENSE_REPORT_RECORD.expenses.customRate, lineExRate);
                        } else {
                            if (baseCurrency == lineCurrency) {
                                updateExpenseLine(i, EXPENSE_REPORT_RECORD.expenses.customRate, 1);
                            } else {
                                updateExpenseLine(i, EXPENSE_REPORT_RECORD.expenses.customRate, transactionExRate);
                            }
                        }

                    }
                }

            } catch (err) {
                Log.error('UpdateExpenseLinePeru.Error', err);
            }

        }

        return { updateExpenseLinePE: updateExpenseLinePE }

    });
