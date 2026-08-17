/**
 * @NApiVersion 2.x
 * @NScriptType Suitelet
 * @NModuleScope Public
 */

/*
  10/09/2022 (Richard Galvez)
  -< Add the "CheckReport" Action, it check if a report has its enabled flow.
*/

define([
  './NS Reporte de Gastos PE/NS_Library_AutomatedExpenses',
  'N/log'
],

  function (
    Flow,
    log
  ) {

    var Actions = {
      'features': function (response, input) {
        response.status = Flow.subsidiaryIsAvailable(input.subsidiary);
      },
      'getChecks': function (response, input) {
        response.status = true;
        response.data = Flow.getRelatedCheckTransactionByNumber(input.number, input.check);

      },
      'getNumberInformation': function (response, input) {
        var numberInformation = Flow.getAmountRelatedInTheNumberER(input.subsidiary, input.number, input.report);
        if (!numberInformation) {
          response.status = false;
        } else {
          response.status = true;
          response.data = numberInformation;
        }
      },
      'getNumbers': function (response, input) {
        var numberList = Flow.getRelatedNumbers(input.employee, input.report);
        if (numberList.length == 0) {
          response.status = false;
        } else {
          response.status = true;
          response.data = numberList;
        }
      },
      'checkReport': function (response, input) {
        if (Flow.theReporthasEnableFlow(input.report)) {
          response.status = true;
          response.data = { message: 'The flow is enabled' };
        } else {
          response.status = false;
          response.data = { message: 'The flow is disabled' };
        }
      }
    }


    function onRequest(scriptContext) {
      if (scriptContext.request.method == 'POST') {

        scriptContext.response.setHeader('Content-Type', 'application/json');
        var response = {
          status: false,
          data: null
        }
        try {
          var headers = scriptContext.request.headers;

          var action = headers["action"];

          if (Actions[action]) {
            var data = JSON.parse(scriptContext.request.body);
            Actions[action](response, data);
          }
        } catch (err) {
          log.error('err', err);
          response.error = err;
        }

        scriptContext.response.write(JSON.stringify(response));
      }
    }

    return {
      onRequest: onRequest
    };

  });
