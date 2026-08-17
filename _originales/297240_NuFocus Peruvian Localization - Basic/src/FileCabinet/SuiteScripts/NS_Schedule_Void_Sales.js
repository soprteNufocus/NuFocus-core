/**
 *@NApiVersion 2.x
 *@NScriptType ScheduledScript
 */
define(['N/search', 'N/record', 'N/email', 'N/runtime', 'N/transaction', 'N/task','N/log','N/config'],
  function(search, record, email, runtime, transaction, task, log, config) {
    function execute(context) {

      try {
        // Busqueda: NS Void Sales Transaction
        var searchTransaction = search.load({
          id: 'customsearch_ns_void_sales_transaccion'
        });

        if (searchTransaction != null) {
            var searchResultTransaction = searchTransaction.run().getRange({
              start: 0,
              end: 950
            });
            //var remainingUsage = runtime.getCurrentScript().getRemainingUsage();
            //log.error("Unidades de memoria", remainingUsage);
            //log.error('searchResultTransaction', searchResultTransaction.length);
            if (searchResultTransaction.length != null && searchResultTransaction.length > 0) {
              var accountingConfig = config.load({
                    type: config.Type.ACCOUNTING_PREFERENCES
                });
                var configValue = accountingConfig.getValue({
                    fieldId: 'REVERSALVOIDING'
                });

              if(configValue){
                accountingConfig.setValue({
                    fieldId: 'REVERSALVOIDING',
                    value: false
                });
              accountingConfig.save();

              for (var i = 0; i < searchResultTransaction.length; i++) {
                var typeTransaction = searchResultTransaction[i].getValue({
                  name: 'abbrev'
                });
                var internalId = searchResultTransaction[i].getValue({
                  name: 'internalid'
                });
                var subsidiary = searchResultTransaction[i].getValue({
                  name: 'subsidiary'
                });
                log.error('typeTransaction - internalId - subsidiary', typeTransaction + ' - ' + internalId + ' - ' + subsidiary);

                if (validarFeature(subsidiary, 7)) {
                  var voidId;
                  switch (typeTransaction) {
                    case 'INV':
                      try {
                        voidId = transaction.void({
                          type: transaction.Type.INVOICE,
                          id: internalId
                        });
                      } catch (e) {
                        log.error('NS - Error al Anular Invoice ' + internalId, e);
                        continue;
                      }

                      break;
                    case 'CREDMEM':
                      try {
                        voidId = transaction.void({
                          type: transaction.Type.CREDIT_MEMO,
                          id: internalId
                        });
                      } catch (e) {
                        log.error('NS - Error al Anular Credit Memo ' + internalId, e);
                        continue;
                      }
                      break;
                    default:
                      continue;
                  }
                }
              }

               accountingConfig.setValue({
                    fieldId: 'REVERSALVOIDING',
                    value: true
                });
                accountingConfig.save();
              } else {
                for (var i = 0; i < searchResultTransaction.length; i++) {
                var typeTransaction = searchResultTransaction[i].getValue({
                  name: 'abbrev'
                });
                var internalId = searchResultTransaction[i].getValue({
                  name: 'internalid'
                });
                var subsidiary = searchResultTransaction[i].getValue({
                  name: 'subsidiary'
                });
                log.error('typeTransaction - internalId - subsidiary', typeTransaction + ' - ' + internalId + ' - ' + subsidiary);

                if (validarFeature(subsidiary, 7)) {
                  var voidId;
                  switch (typeTransaction) {
                    case 'INV':
                      try {
                        voidId = transaction.void({
                          type: transaction.Type.INVOICE,
                          id: internalId
                        });
                      } catch (e) {
                        log.error('NS - Error al Anular Invoice ' + internalId, e);
                        continue;
                      }

                      break;
                    case 'CREDMEM':
                      try {
                        voidId = transaction.void({
                          type: transaction.Type.CREDIT_MEMO,
                          id: internalId
                        });
                      } catch (e) {
                        log.error('NS - Error al Anular Credit Memo ' + internalId, e);
                        continue;
                      }
                      break;
                    default:
                      continue;
                  }
                }
              }
              }
                
              if (searchResultTransaction.length == 950) {
                var mrTask = task.create({
                  taskType: task.TaskType.SCHEDULED_SCRIPT
                });
                mrTask.scriptId = 'customscript_ns_schedule_void_sales';
                mrTask.deploymentId = 'customdeploy_ns_schedule_void_sales';
                mrTask.submit();
              }
            }
          }

      } catch (e) {
        log.error('NS - Error', e);
      }
    }

    function validarFeature(subsidiary, idFeature) {

      try {
  
        if (subsidiary == null || subsidiary == '')
          return false;
          
        var filtros = new Array();
        filtros[0] = search.createFilter({
          name: 'isinactive',
          operator: 'is',
          values: ['F']
        });
        filtros[1] = search.createFilter({
          name: 'internalid',
          operator: 'is',
          values: idFeature
        });
        filtros[2] = search.createFilter({
          name: 'custrecord_ns_feature_subsidiary',
          operator: 'anyof',
          values: subsidiary
        });
        var searchFeatures = search.create({
          type: "customrecord_ns_features",
          filters: filtros,
          columns: ['internalid']
        });
        resultSearchFeatures = searchFeatures.run().getRange({
          start: 0,
          end: 10
        });
        if (resultSearchFeatures.length != null && resultSearchFeatures.length > 0) {
          return true;
        }
  
      } catch (e) {
        log.error('NS - Error - validarFeature', e);
      }
  
      return false;
  
    }

    return {
      execute: execute
    };
  });
