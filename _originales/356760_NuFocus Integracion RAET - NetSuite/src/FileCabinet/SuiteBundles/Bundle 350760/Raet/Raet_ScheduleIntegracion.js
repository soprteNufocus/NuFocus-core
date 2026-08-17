/**
 *@NApiVersion 2.x
 *@NScriptType ScheduledScript
 */
define(['N/search', 'N/record', 'N/email', 'N/runtime', 'N/transaction', 'N/task', 'N/redirect', 'N/format', 'N/config', './lib/Raet_ModuleIntegration'],
  function(search, record, email, runtime, transaction, task, redirect, format, config, libraryRaet) {

    var featureSubs = runtime.isFeatureInEffect({
      feature: "SUBSIDIARIES"
    });

    var userObj = runtime.getCurrentUser();
    var scriptObj = runtime.getCurrentScript();

    function execute(context) {

      try {

        var subsidiaryParameter = scriptObj.getParameter({
          name: 'custscript_raet_subsidiary_schdl'
        });
        var state = scriptObj.getParameter({
          name: 'custscript_raet_state_schdl'
        });
        var periodParameter = scriptObj.getParameter({
          name: 'custscript_raet_period_schdl'
        });
        var idLog = scriptObj.getParameter({
          name: 'custscript_raet_idlog_schdl'
        });
        var firstLine = scriptObj.getParameter({
          name: 'custscript_raet_first_line_schdl'
        });
        var lastLine = scriptObj.getParameter({
          name: 'custscript_raet_last_line_schdl'
        });

        if (firstLine == null || firstLine == '' || lastLine == null || lastLine == '') {
          firstLine = 0;
          lastLine = 600;
        }

        if (state == 1) {

          inactivarRegistros(subsidiaryParameter, periodParameter);

          var searchPeriod = search.lookupFields({
            type: 'accountingperiod',
            id: periodParameter,
            columns: ['startdate', 'enddate']
          });
          var startDate = format.parse({
            value: searchPeriod.startdate,
            type: format.Type.DATE
          });
          startDate = startDate.toISOString().substring(0, 10);
          var endDate = format.parse({
            value: searchPeriod.enddate,
            type: format.Type.DATE
          });
          endDate = endDate.toISOString().substring(0, 10);

          var parameterTrama = {
            subsidiary: subsidiaryParameter,
            dateFrom: startDate,
            dateTo: endDate
          };
          log.error("parameterTrama", parameterTrama);

          var trama = libraryRaet.GetJournal(parameterTrama);
          log.error("trama", trama);

          if (trama == null || trama == '') {
            generarLog(idLog, "Finalizado");
            return;
          }
          trama = JSON.stringify(trama);
          var nCabecera = trama.substring(14, trama.indexOf(','));
          log.error("nCabecera", nCabecera);
          nCabecera = parseInt(nCabecera);

          if (nCabecera == 0) {
            generarLog(idLog, "Finalizado");
            return;
          }

          var cabecera = trama.split("amountCredit");

          for (var i = 0; i < nCabecera; i++) {
            var cabeceraI = cabecera[i + 1];

            var indexFirst = parseInt(cabeceraI.indexOf('id')) + 4;
            var indexLast = parseInt(cabeceraI.indexOf(',', indexFirst));
            var externalID = cabeceraI.substring(indexFirst, indexLast);

            indexFirst = parseInt(cabeceraI.indexOf('journalLines')) + 14;
            indexLast = parseInt(cabeceraI.indexOf(',', indexFirst));
            var journalLines = cabeceraI.substring(indexFirst, indexLast);
            journalLines = parseInt(journalLines);

            var lines = cabeceraI.split("account");

            for (var j = 0; j < journalLines; j++) {

              var linesI = lines[j + 1];

              indexFirst = 3;
              indexLast = parseInt(linesI.indexOf(',', indexFirst)) - 1;
              var accountArray = linesI.substring(indexFirst, indexLast).split('-');

              indexFirst = parseInt(linesI.indexOf('amount')) + 8;
              indexLast = parseInt(linesI.indexOf(',', indexFirst));
              var amount = linesI.substring(indexFirst, indexLast);

              indexFirst = parseInt(linesI.indexOf('sign')) + 7;
              indexLast = parseInt(linesI.indexOf(',', indexFirst)) - 1;
              var sign = linesI.substring(indexFirst, indexLast);

              indexFirst = parseInt(linesI.indexOf('description')) + 14;
              indexLast = parseInt(linesI.indexOf(',', indexFirst)) - 1;
              var description = linesI.substring(indexFirst, indexLast);

              var newRecordData = record.create({
                type: 'customrecord_raet_data',
                isDynamic: true
              });
              newRecordData.setValue({
                fieldId: 'custrecord_raet_external_id',
                value: 'NSRAET' + externalID
              });
              newRecordData.setValue({
                fieldId: 'custrecord_raet_subsidiary',
                value: parseInt(subsidiaryParameter)
              });
              newRecordData.setValue({
                fieldId: 'custrecord_raet_period',
                value: parseInt(periodParameter)
              });
              newRecordData.setValue({
                fieldId: 'custrecord_raet_currency',
                value: 1
              });
              newRecordData.setValue({
                fieldId: 'custrecord_raet_exchange_rate',
                value: 1.00
              });
              newRecordData.setValue({
                fieldId: 'custrecord_raet_memo',
                value: description
              });

              if (accountArray[1] != null && accountArray[1] != '') {
                var searchAccount = search.create({
                  type: "account",
                  filters: [
                    ["isinactive", "is", "F"],
                    "AND",
                    ["number", "is", accountArray[1]]
                  ],
                  columns: ["internalid"]
                });
                var resultAccount = searchAccount.run().getRange({
                  start: 0,
                  end: 10
                });
                if (resultAccount != null && resultAccount.length > 0) {
                  var internalIDAccount = resultAccount[0].getValue({
                    name: 'internalid'
                  });
                  newRecordData.setValue({
                    fieldId: 'custrecord_raet_account_number',
                    value: internalIDAccount
                  });
                }
              }
              var amountDebit = 0;
              var amountCredit = 0;
              switch (sign) {
                case "Debit":
                  amountDebit = parseFloat(amount);
                  break;
                case "Credit":
                  amountCredit = parseFloat(amount);
                  break;
              }
              newRecordData.setValue({
                fieldId: 'custrecord_raet_debit',
                value: amountDebit
              });
              newRecordData.setValue({
                fieldId: 'custrecord_raet_credit',
                value: amountCredit
              });

              var department = parseInt(quitarCeros(accountArray[2]));
              var location = parseInt(quitarCeros(accountArray[3]));
              var clase = parseInt(quitarCeros(accountArray[4]));
              if (department != 0) {
                newRecordData.setValue({
                  fieldId: 'custrecord_raet_department',
                  value: parseInt(department)
                });
              }
              if (location != 0) {
                newRecordData.setValue({
                  fieldId: 'custrecord_raet_location',
                  value: parseInt(location)
                });
              }
              if (clase != 0) {
                newRecordData.setValue({
                  fieldId: 'custrecord_raet_class',
                  value: parseInt(clase)
                });
              }
              newRecordData.setValue({
                fieldId: 'custrecord_raet_state',
                value: 1
              });
              var fecha = new Date();
              newRecordData.setValue({
                fieldId: 'custrecord_raet_registration_date',
                value: new Date(fecha.getDate() + "/" + (fecha.getMonth() + 1) + "/" + fecha.getFullYear())
              });
              newRecordData.save();
            }
          }
        } else { //state == 2

          // Busqueda Record "NS Raet Data"
          var filtros = new Array();
          filtros[0] = search.createFilter({
            name: 'isinactive',
            operator: 'is',
            values: ['F']
          });
          filtros[1] = search.createFilter({
            name: 'custrecord_raet_state',
            operator: 'noneof',
            values: [3]
          });
          filtros[2] = search.createFilter({
            name: 'custrecord_raet_period',
            operator: 'anyof',
            values: [periodParameter]
          });
          if (featureSubs) {
            filtros[3] = search.createFilter({
              name: 'custrecord_raet_subsidiary',
              operator: 'anyof',
              values: [subsidiaryParameter]
            });
          }

          var searchRaetDATA = search.create({
            type: 'customrecord_raet_data',
            columns: [{
              name: 'custrecord_raet_external_id',
              sort: search.Sort.ASC
            }, "internalid", "custrecord_raet_subsidiary", "custrecord_raet_date", "custrecord_raet_currency", "custrecord_raet_exchange_rate", "custrecord_raet_memo", "custrecord_raet_account_number", "custrecord_raet_debit", "custrecord_raet_credit", "custrecord_raet_department", "custrecord_raet_location", "custrecord_raet_class"],
            filters: filtros
          });

          var resultRaetDATA = searchRaetDATA.run().getRange({
            start: firstLine,
            end: lastLine
          });
          if (resultRaetDATA != null && resultRaetDATA.length > 0) {
            for (var i = 0; i < resultRaetDATA.length; i++) {

              var idJournals_Array = new Array();

              var externalID = resultRaetDATA[i].getValue({
                name: 'custrecord_raet_external_id'
              });

              var recordJE = record.create({
                type: 'journalentry',
                isDynamic: true
              });
              recordJE.setValue({
                fieldId: 'subsidiary',
                value: subsidiaryParameter
              });
              recordJE.setValue({
                fieldId: 'postingperiod',
                value: periodParameter
              });
              var trandate = resultRaetDATA[i].getValue({
                name: 'custrecord_raet_date'
              });
              var trandateFormat = format.parse({
                value: trandate,
                type: format.Type.DATE
              });
              recordJE.setValue({
                fieldId: 'trandate',
                value: trandateFormat
              });
              var currency = resultRaetDATA[i].getValue({
                name: 'custrecord_raet_currency'
              });
              recordJE.setValue({
                fieldId: 'currency',
                value: currency
              });
              recordJE.setValue({
                fieldId: 'memo',
                value: externalID
              });

              for (var j = i; j < resultRaetDATA.length; j++) {
                idJournals_Array.push(resultRaetDATA[j].getValue('internalid'));
                var externalIdAux = resultRaetDATA[j].getValue({
                  name: 'custrecord_raet_external_id'
                });
                if (externalID != externalIdAux) {
                  i = j - 1;
                  break;
                }
                recordJE.selectNewLine({
                  sublistId: 'line'
                });
                var account = resultRaetDATA[i].getValue({
                  name: 'custrecord_raet_account_number'
                });
                recordJE.setCurrentSublistValue({
                  sublistId: 'line',
                  fieldId: 'account',
                  value: account
                });
                var amountDebit = resultRaetDATA[j].getValue({
                  name: 'custrecord_raet_debit'
                });
                recordJE.setCurrentSublistValue({
                  sublistId: 'line',
                  fieldId: 'debit',
                  value: parseFloat(amountDebit)
                });
                var amountCredit = resultRaetDATA[j].getValue({
                  name: 'custrecord_raet_credit'
                });
                recordJE.setCurrentSublistValue({
                  sublistId: 'line',
                  fieldId: 'credit',
                  value: parseFloat(amountCredit)
                });
                var memo = resultRaetDATA[j].getValue({
                  name: 'custrecord_raet_memo'
                });
                recordJE.setCurrentSublistValue({
                  sublistId: 'line',
                  fieldId: 'memo',
                  value: memo
                });
                var departmentJournal = resultRaetDATA[j].getValue({
                  name: 'custrecord_raet_department'
                });
                if (departmentJournal != null && departmentJournal != '') {
                  recordJE.setCurrentSublistValue({
                    sublistId: 'line',
                    fieldId: 'department',
                    value: departmentJournal
                  });
                }
                var classJournal = resultRaetDATA[j].getValue({
                  name: 'custrecord_raet_class'
                });
                if (classJournal != null && classJournal != '') {
                  recordJE.setCurrentSublistValue({
                    sublistId: 'line',
                    fieldId: 'class',
                    value: classJournal
                  });
                }
                var locJournal = resultRaetDATA[j].getValue({
                  name: 'custrecord_raet_location'
                });
                if (locJournal != null && locJournal != '') {
                  recordJE.setCurrentSublistValue({
                    sublistId: 'line',
                    fieldId: 'location',
                    value: locJournal
                  });
                }
                recordJE.commitLine({
                  sublistId: 'line'
                });

                if (j == (resultRaetDATA.length - 1)) {
                  i = j;
                }
              }
              try {
                var idJournal = recordJE.save({
                  enableSourcing: true,
                  ignoreMandatoryFields: true
                });


                for (k = 0; k < idJournals_Array.length; k++) {
                  record.submitFields({
                    type: 'customrecord_raet_data',
                    id: idJournals_Array[k],
                    values: {
                      custrecord_raet_journal_id: idJournal,
                      custrecord_raet_state: 2
                    },
                    options: {
                      enableSourcing: false,
                      ignoreMandatoryFields: true
                    }
                  });
                }

              } catch (e) {
                log.error('NS - guardado Journal', e);
              }

              var remainingUsage = scriptObj.getRemainingUsage();

              if (i == 600 || remainingUsage <= 500) {
                var mrTask = task.create({
                  taskType: task.TaskType.SCHEDULED_SCRIPT
                });
                mrTask.scriptId = 'customscript_raet_scheduleintegracion';
                mrTask.deploymentId = 'customdeploy_raet_scheduleintegracion';
                mrTask.params = {
                  'custscript_raet_subsidiary_schdl': subsidiaryParameter,
                  'custscript_raet_period_schdl': periodParameter,
                  'custscript_raet_state_schdl': state,
                  'custscript_raet_idlog_schdl': idLog,
                  'custscript_ns_first_line': firstLine,
                  'custscript_ns_last_line': lastLine
                };
                mrTask.submit();
              }
            }
          }
        }

        generarLog(idLog, "Finalizado");

        return true;

      } catch (e) {
        generarLog(idLog, "Ocurrió un error");
        log.error('NS - Error', e);
      }
    }

    function quitarCeros(txt) {

      try {
        if (txt != '' && txt != null) {
          var txtNumber = txt.replace(/^0+/, '');
          if (txtNumber != '' && txtNumber != null)
            return txtNumber;
        }
        return 0;
      } catch (e) {
        log.error('NS - quitarCeros', e);
      }
    }

    function generarLog(idLog, estadoLog) {
      try {
        if (idLog == 0) {
          return;
        }
        record.submitFields({
          type: 'customrecord_raet_generation_log',
          id: idLog,
          values: {
            custrecord_raet_estatus_log: estadoLog
          },
          options: {
            enableSourcing: false,
            ignoreMandatoryFields: true
          }
        });

      } catch (e) {
        log.error('NS - generarLog', e);
      }
    }

    function inactivarRegistros(subsidiaryParameter, periodParameter) {
      try {

        // Busqueda Record "NS Raet Data"
        var filtros = new Array();
        filtros[0] = search.createFilter({
          name: 'isinactive',
          operator: 'is',
          values: ['F']
        });
        filtros[1] = search.createFilter({
          name: 'custrecord_raet_state',
          operator: 'noneof',
          values: 3
        });
        filtros[2] = search.createFilter({
          name: 'custrecord_raet_period',
          operator: 'anyof',
          values: [periodParameter]
        });
        if (featureSubs) {
          filtros[3] = search.createFilter({
            name: 'custrecord_raet_subsidiary',
            operator: 'anyof',
            values: [subsidiaryParameter]
          });
        }

        var searchRaetDATA = search.create({
          type: 'customrecord_raet_data',
          columns: [{
            name: 'custrecord_raet_external_id',
            sort: search.Sort.ASC
          }, "internalid", "custrecord_raet_state", "custrecord_raet_journal_id"],
          filters: filtros
        });

        var resultRaetDATA = searchRaetDATA.run();
        var blnVoid = false;
        var prefVoid = userObj.getPreference({
          name: "REVERSALVOIDING"
        });
        var accountingConfig;
        if (prefVoid == true) {
          blnVoid = true;
          accountingConfig = config.load({
            type: config.Type.ACCOUNTING_PREFERENCES
          });
          accountingConfig.setValue({
            fieldId: 'REVERSALVOIDING',
            value: false
          });
          accountingConfig.save();
        }

        var idJournalAux = 0;
        resultRaetDATA.each(function(result) {
          var internalID = result.getValue(resultRaetDATA.columns[1]);
          var stateRecord = result.getValue(resultRaetDATA.columns[2]);
          if (stateRecord == 2) {
            var idJournal = result.getValue(resultRaetDATA.columns[3]);
            if (idJournal != idJournalAux) {
              transaction.void({
                type: 'journalentry',
                id: idJournal
              });
              idJournalAux = idJournal;
            }
          }
          record.submitFields({
            type: 'customrecord_raet_data',
            id: internalID,
            values: {
              custrecord_raet_state: 3
            },
            options: {
              enableSourcing: false,
              ignoreMandatoryFields: true
            }
          });
          return true;
        });

        if (blnVoid) {
          accountingConfig.setValue({
            fieldId: 'REVERSALVOIDING',
            value: true
          });
          accountingConfig.save();
        }
      } catch (e) {
        log.error('NS - inactivarRegistros', e);
      }
    }

    return {
      execute: execute
    };
  });
