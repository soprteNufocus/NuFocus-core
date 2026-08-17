/**
 * @NApiVersion 2.1
 * @NModuleScope Public
 */

define(['N/url', './lib/NS_Library_Language'],

  function (url, Language) {

    /* Define Modules */
    //var url = N.url;

    /* Global Variables */
    var suiteletRequestInformation = {
      scriptId: 'customscript_ns_suitelet_auto_exp_op',
      deploymentId: 'customdeploy_ns_suitelet_auto_exp_op'
    }

    function getPath() {
      return url.resolveScript(suiteletRequestInformation);
    }

    function createCustomHttpRequest(action, data) {
      var request = new XMLHttpRequest();
      request.open('POST', getPath(), false);
      request.setRequestHeader('action', action);
      request.send(JSON.stringify(data));
      return JSON.parse(request.response);
    }

    function getAmountRelatedInTheNumberER(subsidiary, numberER, report) {
      return createCustomHttpRequest('getNumberInformation', {
        subsidiary: subsidiary,
        number: numberER,
        report: report
      });
    }

    function getRelatedCheckTransactionByNumber(number, check) {
      return createCustomHttpRequest('getChecks', {
        number: number,
        check: check
      });
    }

    function getRelatedNumbers(employee, report) {
      return createCustomHttpRequest('getNumbers', {
        employee: employee,
        report: report
      });
    }

    function subsidiaryIsAvailable(subsidiary) {
      return createCustomHttpRequest('features', {
        subsidiary: subsidiary
      });
    }

    function theReporthasEnableFlow(report) {
      return createCustomHttpRequest('checkReport', {
        report: report
      });
    }

    return {
      MessageManager: Language,
      subsidiaryIsAvailable: subsidiaryIsAvailable,
      getAmountRelatedInTheNumberER: getAmountRelatedInTheNumberER,
      getRelatedCheckTransactionByNumber: getRelatedCheckTransactionByNumber,
      getRelatedNumbers: getRelatedNumbers,
      theReporthasEnableFlow: theReporthasEnableFlow
    }
  });
