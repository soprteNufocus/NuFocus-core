/**
 * @NApiVersion 2.x
 * @NModuleScope Public
 */

/*
  10/08/2022 (Richard Galvez)
  -< the "manageForm" function was changed, now it check if the remaining amount related to Number ER
     is greather than to 0.
  -< the "saveExpenseInTheNumberER" function was changed the behavior, Now the input of the function is a
     record Object.
  10/09/2022 (Richard Galvez)
  -< The Standard field refering to NumberER will now be visible.
*/

define([
  './lib/NS_Library_Features',
  './lib/NS_Library_Record_NumberER',
  './lib/NS_Library_Record_ReportType',
  'N'
],

  function (
    NoFocusFeatures,
    NumberEROperations,
    ReportTypeOperations,
    N
  ) {

    var record = N.record;
    var search = N.search;
    var runtime = N.runtime;
    var log = N.log;

    function saveAmountInTheNumberER(checkId) {
      var checkRecord = record.load({
        type: 'check',
        id: checkId
      });

      var amount = checkRecord.getValue('usertotal');
      var exrate = checkRecord.getValue('exchangerate');
      var currency = checkRecord.getValue('currency');

      var numberER = checkRecord.getValue('custbody_ns_number_er');
      var checkId = checkId;
      NumberEROperations.updateAmount(numberER, amount, exrate, currency,checkId);
    }

    function saveExpenseInTheNumberER(expenseRecord) {

      // var expenseRecord = record.load({
      //   type: 'expensereport',
      //   id: expenseId
      // });

      var numberER = expenseRecord.getValue('custbody_ns_number_er');
      if (numberER)
        NumberEROperations.updateExpense(numberER);

    }

    function getAmountRelatedInTheNumberER(subsidiary, numberER, report) {

      var response = null;

      var Setup = NoFocusFeatures.load(subsidiary);
      if (Setup.isEnabled(NoFocusFeatures.Features.REPORT_EXPENSE_CHECK)) {
        if (ReportTypeOperations.isEnableTheFlow(report)) {
          response = NumberEROperations.getAmount(numberER);
        }
      }
      return response;
    }

    function getRelatedCheckTransactionByNumber(number, check) {
      return NumberEROperations.getRelatedCheckTransaction(number, check);
    }

    function getRelatedNumbers(employee, report) {
      return NumberEROperations.getNumbers(employee, report);
    }

    function subsidiaryIsAvailable(subsidiary) {
      var Setup = NoFocusFeatures.load(subsidiary);
      return Setup.isEnabled(NoFocusFeatures.Features.REPORT_EXPENSE_CHECK);
    }

    function manageForm(mode, recordContext, form) {

      if (runtime.executionContext == 'USERINTERFACE') {

        if (['edit', 'copy', 'create'].indexOf(mode) > -1) {

          var numberERField = form.getField('custbody_ns_number_er');
          //numberERField.updateDisplayType({
          //   displayType: 'HIDDEN'
          // });

          var numberERcustomField = form.addField({
            id: 'custpage_custbody_ns_number_er',
            type: 'select',
            label: numberERField.label
          });

          form.insertField({
            field: numberERcustomField,
            nextfield: numberERField.id
          });

          var employee = recordContext.getValue('entity');
          var report = recordContext.getValue('custbody_ns_report_type');
          var currentNumber = recordContext.getValue('custbody_ns_number_er');
          if (employee && report) {
            var numberErList = NumberEROperations.getNumbers(employee, report);
           numberERcustomField.addSelectOption({
              value: "",
              text: "",
            });

            numberErList.forEach(function (line) {

              if (line.remainingAmount > 0 || line.id == currentNumber) {
                numberERcustomField.addSelectOption({
                  value: line.id,
                  text: line.text,
                });
              }
            });
            numberERcustomField.defaultValue = numberERField.defaultValue;
          }

        }

      }

    }

    function theReporthasEnableFlow(report) {
      return ReportTypeOperations.isEnableTheFlow(report);
    }

    return {
      manageForm: manageForm,
      saveExpenseInTheNumberER: saveExpenseInTheNumberER,
      saveAmountInTheNumberER: saveAmountInTheNumberER,
      getAmountRelatedInTheNumberER: getAmountRelatedInTheNumberER,
      subsidiaryIsAvailable: subsidiaryIsAvailable,
      getRelatedCheckTransactionByNumber: getRelatedCheckTransactionByNumber,
      getRelatedNumbers: getRelatedNumbers,
      theReporthasEnableFlow: theReporthasEnableFlow
    }
  });
