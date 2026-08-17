/**
 *@NApiVersion 2.x
 *@NScriptType ScheduledScript
 */
define(['N/search', 'N/record', 'N/email', 'N/runtime', 'N/transaction', 'N/task'],
  function(search, record, email, runtime, transaction, task) {
    function execute(context) {

      try {
        // Busqueda: NS PE Expense Report without Exchange Rate
        var searchTransaction = search.load({
          id: 'customsearch_ns_pe_er_without_excha_rate'
        });

        var firstLine = runtime.getCurrentScript().getParameter({
            name: 'custscript_ns_first_line'
        });
        var lastLine = runtime.getCurrentScript().getParameter({
            name: 'custscript_ns_last_line'
        });

        if (lastLine == null || lastLine == '') {
          firstLine = 0;
          lastLine = 300;
        }

        if (searchTransaction != null) {
          var searchResultTransaction = searchTransaction.run().getRange({
            start: firstLine,
            end: lastLine
          });

          if (searchResultTransaction.length != null && searchResultTransaction.length > 0) {

            for (var i = 0; i < searchResultTransaction.length; i++) {

              var idTransaction = searchResultTransaction[i].getValue({
                name: 'internalid'
              });

              var recordObj = record.load({
                type: 'expensereport',
                id: idTransaction,
                isDynamic: false
              });

              var nExpenses = recordObj.getLineCount({
                sublistId: 'expense'
              });

              var bln = false;

              for (var j = 0; j < nExpenses; j++) {
                var exchangeRate = recordObj.getSublistValue({
                  sublistId: 'expense',
                  fieldId: 'exchangerate',
                  line: j
                });

                var exchangeRateNS = recordObj.getSublistValue({
                  sublistId: 'expense',
                  fieldId: 'custcol_ns_pe_exchan_rate',
                  line: j
                });

                if (exchangeRateNS == 0 || exchangeRate == '') {
                  recordObj.setSublistValue({
                    sublistId: 'expense',
                    fieldId: 'custcol_ns_pe_exchan_rate',
                    line: j,
                    value: exchangeRate
                  });
                  bln = true;
                }

              }

              if (bln == true) {
                var recordId = recordObj.save();
              }

              /*var userObj = runtime.getCurrentUser();
              var remainingUsage = runtime.getCurrentScript().getRemainingUsage();
              log.error("Lib_WHT_Transaction - Unidades de memoria", remainingUsage);*/
            }

            firstLine = lastLine;
            lastLine = firstLine + 300;

            if (searchResultTransaction.length == 300) {
              var mrTask = task.create({
                taskType: task.TaskType.SCHEDULED_SCRIPT
              });
              mrTask.scriptId = 'customscript_ns_schedule_act_exchangrate';
              mrTask.deploymentId = 'customdeploy_ns_schedule_act_exchangrate';
              mrTask.params = {
                'custscript_ns_first_line': firstLine,
                'custscript_ns_last_line': lastLine
              };
              mrTask.submit();
            }
          }
        }

      } catch (e) {
        log.error('NS - Error', e);
      }
    }
    return {
      execute: execute
    };
  });
