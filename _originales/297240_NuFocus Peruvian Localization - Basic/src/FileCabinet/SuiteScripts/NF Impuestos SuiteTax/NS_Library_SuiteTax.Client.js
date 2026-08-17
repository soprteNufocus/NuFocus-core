/**
 * @NApiVersion 2.1
 * 
 */
define([
    'N',
    './middleware/NS_Library_TaxRulesClient',
    'N/runtime'
],

    function (
        N,
        TaxRulesClient,
      runtime
    ) {

        const currentRecord = N.currentRecord;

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


        const loadingPage = `
        <div id="loading_tax_details" style="padding:20px;background:#D4E6F1">
            <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/fomantic-ui/2.9.2/components/loader.min.css"
                crossorigin="anonymous" referrerpolicy="no-referrer">
                <div class="ui mini active inline loader"></div>
                <i class="spinner loading icon"></i>
             <span style="font-size:14px;margin-left:2px">Create Tax Details</span>
        </div>`


        function printLoading() {
            document.getElementById('div__title').innerHTML += loadingPage;
            showTaxButtons(false);
        }

        function showTaxButtons(status) {
            if (status == false) {
                document.getElementById('tr_custpage_taxdetails_button').style.display = 'none';
                if (document.getElementById('tr_secondarycustpage_taxdetails_button'))
                    document.getElementById('tr_secondarycustpage_taxdetails_button').style.display = 'none';
            } else {
                document.getElementById('tr_custpage_taxdetails_button').style.display = '';
                if (document.getElementById('tr_secondarycustpage_taxdetails_button'))
                    document.getElementById('tr_secondarycustpage_taxdetails_button').style.display = '';
            }

        }


        async function addTaxDetailsLines(recordContext, lines) {

            let containerElement = document.getElementsByClassName('bdtabblock');

            containerElement[0].style.display = 'none';

            let clearButton = document.getElementById('clearsplitstaxdetails');
            if (clearButton)
                clearButton.click();

            window["_taxdetails"] = {
                position: 0,
                lines: lines
            }


            let line = lines[0];

            console.log(line.ref);

            recordContext.selectNewLine('taxdetails');

            recordContext.setCurrentSublistValue('taxdetails', CONTEXT.columns.reference, line.ref);

            recordContext.setCurrentSublistValue('taxdetails', CONTEXT.columns.tax_taxtype, line.type);

        }


        function executeExpenseReportSuiteTax() {

            try {
                let recordContext = currentRecord.get();

                let country = recordContext.getValue('nexus');

                if (!country) {
                    alert('The Nexus Field is empty');
                    return
                }

                let subsidiary = recordContext.getValue('subsidiary')

                if (!subsidiary) {
                    alert('The Subsidiary field is empty');
                    return
                }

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

                let codes = expenseLines.map(line => { return line.code })


                printLoading();

                TaxRulesClient.getDataAsync(codes, country, subsidiary, function (taxRules) {

                    expenseLines = expenseLines.map(line => {

                        let resultSet = {};

                        resultSet.ref = line.ref;
                        resultSet.amount = line.amount;

                        resultSet = { ...resultSet, ...taxRules[line.code] }

                        return resultSet;
                    })

                    new Promise(r => { addTaxDetailsLines(recordContext, expenseLines) })

                })


            } catch (err) {
                alert('An Error was detected. Check the Console Log');
                console.error(err);
            }



        }

        function postSourcingExpenseReportSuiteTax(scriptContext) {

            let recordContext = scriptContext.currentRecord;

            if (scriptContext.sublistId == 'taxdetails' && scriptContext.fieldId == 'taxtype') {

                if (!window["_taxdetails"])
                    return true;

                let lines = window["_taxdetails"].lines;
                let position = window["_taxdetails"].position
                let line = lines[position];

                recordContext.setCurrentSublistValue('taxdetails', CONTEXT.columns.tax_taxcode, line.code);
                recordContext.setCurrentSublistValue('taxdetails', CONTEXT.columns.tax_taxbasix, line.amount);
                recordContext.setCurrentSublistValue('taxdetails', CONTEXT.columns.tax_taxrate, parseFloat(line.rate));
                recordContext.setCurrentSublistValue('taxdetails', CONTEXT.columns.tax_taxamount, (parseFloat(line.rate) * line.amount) / 100);
                recordContext.commitLine('taxdetails');

                window["_taxdetails"].position++;
                position = window["_taxdetails"].position;
                line = lines[position];
                if (position < lines.length) {
                    recordContext.setCurrentSublistValue('taxdetails', CONTEXT.columns.reference, line.ref);

                    recordContext.setCurrentSublistValue('taxdetails', CONTEXT.columns.tax_taxtype, line.type);
                } else {
                    window["_taxdetails"] = null;
                    let containerElement = document.getElementsByClassName('bdtabblock');
                    containerElement[0].style.display = '';
                    let percentElement = document.getElementById('loading_tax_details');
                    percentElement.remove();
                    showTaxButtons(true);
                }

            }
        }

        function isThereTaxDetails(scriptContext) {

            let recordContext = scriptContext.currentRecord;

            let taxDetailsCount = recordContext.getLineCount('taxdetails');

            let expenseCount = recordContext.getLineCount('expense');

            let country = recordContext.getText('nexus');
            //console.log("country", country + " Star: " + country.startsWith('Per'));

          if (country.startsWith('Per')){
            let linesWithTax = 0;

            for (var i = 0; i < expenseCount; i++) {

                let code = recordContext.getSublistValue('expense', CONTEXT.columns.ex_taxCode, i);

                if (code) linesWithTax++;

            }

            if (taxDetailsCount != linesWithTax) {
                alert('Missing Tax Lines.\nYou must click on the "Generate Tax Lines" button.')
                return false;
            }
          }
            return true;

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

        return {
            executeExpenseReportSuiteTax,
            postSourcingExpenseReportSuiteTax,
            isThereTaxDetails,
          isSuiteTaxExpense
        }

    });
