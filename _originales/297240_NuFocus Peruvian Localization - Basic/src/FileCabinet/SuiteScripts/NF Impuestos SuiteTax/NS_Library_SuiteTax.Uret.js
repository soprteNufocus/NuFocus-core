/**
 * @NApiVersion 2.1
 */
define([
    'N',
    './classes/NS_Library_TaxRules.Class',
],

    (
        N,
        TaxRulesClass

    ) => {

        const { log, search, record, runtime, https } = N;


        const CONTEXT = {
            columns: {
                'reference': 'taxdetailsreference',
                'ex_taxCode': 'custcol_ns_ln_impuesto_st',
                'ex_amount': 'amount',
                'tax_name': 'linename',
                'tax_netamount': 'netamount',
                'tax_taxtype': 'taxtype',
                'tax_taxcode': 'taxcode',
                'tax_taxbasix': 'taxbasis',
                'tax_taxrate': 'taxrate',
                'tax_taxamount': 'taxamount'
            }
        }


        function isSuiteTaxExpense(scriptContext) {

            if (runtime.executionContext != 'USERINTERFACE')
                return false;


            if (scriptContext.type == 'view' || scriptContext.type == 'delete')
                return false;


            if (!runtime.isFeatureInEffect('tax_overhauling'))
                return false;

            return true;
        }


        function executeExpenseReportTaxDetails(expense) {

            let recordContext = record.load({
                type: 'expensereport',
                id: expense,
                isDynamic: true
            })

            let expenseLines = [];

            let expenseLength = recordContext.getLineCount('expense');

            for (var i = 0; i < expenseLength; i++) {

                let code = recordContext.getSublistValue('expense', CONTEXT.columns.ex_taxCode, i);
                let amount = recordContext.getSublistValue('expense', CONTEXT.columns.ex_amount, i);
                let reference = recordContext.getSublistValue('expense', CONTEXT.columns.reference, i);

                if (code) {
                    expenseLines.push({ ref: reference, code: code, amount: amount })
                }
            }

            let codes = expenseLines.map(node => { return node.code; });

            let TaxRules = new TaxRulesClass(codes, nexus, subsidiary);

            expenseLines = expenseLines.map(line => {

                let resultSet = {};

                resultSet.ref = line.ref;
                resultSet.amount = line.amount;

                resultSet = { ...resultSet, ...TaxRules.get(line.code) }

                return resultSet;
            });

            log.debug('expense.lines', expenseLines);

            expenseLines.forEach(line => {
                recordContext.selectNewLine('taxdetails');
                recordContext.setCurrentSublistValue('taxdetails', CONTEXT.columns.reference, line.ref);
                recordContext.setCurrentSublistValue('taxdetails', CONTEXT.columns.tax_taxtype, line.type);
                recordContext.setCurrentSublistValue('taxdetails', CONTEXT.columns.tax_taxcode, line.code);
                recordContext.setCurrentSublistValue('taxdetails', CONTEXT.columns.tax_taxbasix, line.amount);
                recordContext.setCurrentSublistValue('taxdetails', CONTEXT.columns.tax_taxrate, parseFloat(line.rate));
                recordContext.setCurrentSublistValue('taxdetails', CONTEXT.columns.tax_taxamount, (parseFloat(line.rate) * line.amount) / 100);
                recordContext.commitLine('taxdetails');
            })

            recordContext.save();

        }

        function addExpenseReportTaxDetails(scriptContext) {

            try {

                if (!runtime.isFeatureInEffect('tax_overhauling'))
                    return false;


                if (scriptContext.type == 'delete')
                    return

                if (runtime.executionContext == 'USERINTERFACE') {
                    log.debug('ExpenseReport.Tax Details', 'The execution context is userinterface')
                    return false;
                }

                let recordContext = scriptContext.newRecord;

                let subsidiary = recordContext.getValue('subsidiary');

                let nexus = recordContext.getValue('nexus');

                if (!subsidiary || !nexus) {
                    log.debug('ExpenseReport.Tax Details', 'The nexus or subsdiary is empty')
                    return ;
                }

                let taxDetailsLength = recordContext.getLineCount('taxdetails');
                if (taxDetailsLength > 0) {
                    log.debug('ExpenseReport.Tax Details', 'The Tax details list aready has lines.')
                    return;
                }

                let response = https.requestRestlet({
                    scriptId: 'customscript_nf_taxdetails_expense_rest',
                    deploymentId: 'customdeploy_nf_taxdetails_expense_rest',
                    method: 'GET',
                    urlparams: { 'expense': scriptContext.newRecord.id }
                })

                log.debug('TaxDetails', response.body)



            } catch (err) {
                log.error('addExpenseReportTaxDetails.Error', err);
            }
        }


        return {
            isSuiteTaxExpense,
            addExpenseReportTaxDetails,
            executeExpenseReportTaxDetails
        }



    });
