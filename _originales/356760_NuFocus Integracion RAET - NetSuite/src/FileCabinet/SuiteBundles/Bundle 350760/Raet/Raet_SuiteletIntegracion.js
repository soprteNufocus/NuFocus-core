/**
 *@NApiVersion 2.x
 *@NScriptType Suitelet
 */
define(['N/ui/serverWidget', 'N/email', 'N/record', 'N/runtime', 'N/search', 'N/redirect', 'N/task', 'N/log', 'N/file', 'N/encode'],
  function (ui, email, record, runtime, search, redirect, task, log, file, encode) {

    var featureSubs = runtime.isFeatureInEffect({
      feature: "SUBSIDIARIES"
    });
    var userObj = runtime.getCurrentUser();
    var language = userObj.getPreference({
      name: "LANGUAGE"
    });
    language = language.substring(0, 2);
    var idLog = 0;

    function onRequest(context) {

      if (context.request.method === 'GET') {

        var msjHtml = '';

        // Obtenemos parametros
        var filterSubsidiary = context.request.parameters.custscript_raet_subsidiary;
        var filterPeriod = context.request.parameters.custscript_raet_period;
        var state = context.request.parameters.custscript_raet_state;
        // State 0: Existen registros para los filtros ingresados
        // State 1: Llenado del record "NS Raet Data"
        // State 2: Creacion de Journals

        var form = ui.createForm({
          title: 'Integración RAET'
        });

        var groupAlert = form.addFieldGroup({
          id: 'group_alert',
          label: "Alerta"
        });
        var fieldHTML = form.addField({
          id: 'custpage_text',
          type: ui.FieldType.INLINEHTML,
          label: '_',
          container: "group_alert"
        });

        // Agregamos filtros
        var groupEntity = form.addFieldGroup({
          id: 'group_filters',
          label: "Filtros"
        });
        var field_subsidiary = form.addField({
          id: 'custpage_subsidiary',
          type: ui.FieldType.SELECT,
          source: 'subsidiary',
          label: 'Subsidiaria',
          container: 'group_filters'
        });
        var field_acc_period = form.addField({
          id: 'custpage_field_acc_period',
          type: ui.FieldType.SELECT,
          source: 'accountingperiod',
          label: 'Periodo Contable',
          container: 'group_filters'
        });
        // Campos ocultos
        var field_state = form.addField({
          id: 'custpage_field_state',
          type: ui.FieldType.INTEGER,
          label: 'Estado'
        });
        field_state.updateDisplayType({
          displayType: ui.FieldDisplayType.HIDDEN
        });
        var field_number = form.addField({
          id: 'custpage_field_number',
          type: ui.FieldType.TEXTAREA,
          label: 'Internal ID Sublist'
        });
        field_number.updateDisplayType({
          displayType: ui.FieldDisplayType.HIDDEN
        });

        //Seteamos Filtros
        if (state != '' && state != null) {
          field_subsidiary.updateDisplayType({
            displayType: ui.FieldDisplayType.DISABLED
          });
          field_subsidiary.defaultValue = filterSubsidiary;
          field_acc_period.updateDisplayType({
            displayType: ui.FieldDisplayType.DISABLED
          });
          field_acc_period.defaultValue = filterPeriod;
          field_state.defaultValue = state;
        }

        // Validacion de Schedule en Cola
        var blnSchedule = true;
        if (state == 1 || state == 2) {
          var field_scheduleState = form.addField({
            id: 'custpage_field_schedule_state',
            type: ui.FieldType.TEXT,
            label: 'Estado'
          });
          field_scheduleState.updateDisplayType({
            displayType: ui.FieldDisplayType.DISABLED
          });

          // Busqueda Record "NS Raet Generation Log"
          var filtros = new Array();
          filtros[0] = search.createFilter({
            name: 'isinactive',
            operator: 'is',
            values: ['F']
          });
          filtros[1] = search.createFilter({
            name: 'custrecord_raet_period_log',
            operator: 'anyof',
            values: filterPeriod
          });
          if (featureSubs) {
            filtros[2] = search.createFilter({
              name: 'custrecord_raet_subsidiary_log',
              operator: 'anyof',
              values: filterSubsidiary
            });
          }
          var searchRaetLog = search.create({
            type: 'customrecord_raet_generation_log',
            columns: ["custrecord_raet_estatus_log"],
            filters: filtros
          });

          var resultRaetLog = searchRaetLog.run().getRange({
            start: 0,
            end: 2
          });
          if (resultRaetLog != null && resultRaetLog.length != 0) {
            var estatusLog = resultRaetLog[0].getValue({
              name: 'custrecord_raet_estatus_log'
            });
            field_scheduleState.defaultValue = estatusLog;
            if (estatusLog == 'Procesando...') {
              blnSchedule = false;
            }
          } else {
            field_scheduleState.defaultValue = 'Procesando...';
            blnSchedule = false;
          }
        }

        if (blnSchedule) { // Si el Schedule finalizo
          if (state == 1 || state == 0) {
            // Creacion de Sublista
            var sublist_Data = form.addSublist({
              id: 'sublist_data',
              type: ui.SublistType.STATICLIST,
              label: 'Data RAET'
            });
            var fieldSub_ExternalID = sublist_Data.addField({
              id: 'externalid',
              type: ui.FieldType.TEXT,
              label: 'Externa ID'
            });
            if (featureSubs) {
              var fieldSub_Subs = sublist_Data.addField({
                id: 'subsidiary',
                type: ui.FieldType.TEXT,
                label: 'Subsidiaria'
              });
            }
            var fieldSub_Currency = sublist_Data.addField({
              id: 'currency',
              type: ui.FieldType.TEXT,
              label: 'Moneda'
            });
            var fieldSub_Memo = sublist_Data.addField({
              id: 'memo',
              label: 'Memo',
              type: ui.FieldType.TEXT
            });
            var fieldSub_Account = sublist_Data.addField({
              id: 'account',
              label: 'Cuenta Contable',
              type: ui.FieldType.TEXT
            });
            var fieldSub_Debit = sublist_Data.addField({
              id: 'debit',
              label: 'Monto Débito',
              type: ui.FieldType.CURRENCY
            });
            var fieldSub_Credit = sublist_Data.addField({
              id: 'credit',
              label: 'Monto Crédito',
              type: ui.FieldType.CURRENCY
            });
            var fieldSub_Department = sublist_Data.addField({
              id: 'department',
              label: 'Departamento',
              type: ui.FieldType.TEXT
            });
            var fieldSub_Class = sublist_Data.addField({
              id: 'class',
              label: 'Clase',
              type: ui.FieldType.TEXT
            });
            var fieldSub_Location = sublist_Data.addField({
              id: 'location',
              label: 'Ubicación',
              type: ui.FieldType.TEXT
            });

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
              values: [filterPeriod]
            });

            if (featureSubs) {
              filtros[3] = search.createFilter({
                name: 'custrecord_raet_subsidiary',
                operator: 'anyof',
                values: [filterSubsidiary]
              });
            }

            var searchRaetDATA = search.create({
              type: 'customrecord_raet_data',
              columns: ["internalid", {
                name: 'custrecord_raet_external_id',
                sort: search.Sort.ASC
              }, "custrecord_raet_subsidiary", "custrecord_raet_currency", "custrecord_raet_memo", "custrecord_raet_account_number", "custrecord_raet_debit", "custrecord_raet_credit", "custrecord_raet_department", "custrecord_raet_class", "custrecord_raet_location"],
              filters: filtros
            });


            var resultRaetDATA = searchRaetDATA.run();
            var i = 0;
            var internalsID_Sublist = '';

            resultRaetDATA.each(function (result) {
              internalsID_Sublist = internalsID_Sublist + '-' + result.getValue(resultRaetDATA.columns[0]);
              var externalID = result.getValue(resultRaetDATA.columns[1]);
              if (externalID != '' && externalID != null) {
                sublist_Data.setSublistValue({
                  id: 'externalid',
                  line: i,
                  value: externalID
                });
              }
              if (featureSubs) {
                var subsidiary_Raet = result.getText(resultRaetDATA.columns[2]);
                if (subsidiary_Raet != '' && subsidiary_Raet != null) {
                  sublist_Data.setSublistValue({
                    id: 'subsidiary',
                    line: i,
                    value: subsidiary_Raet
                  });
                }
              }
              var currency_Raet = result.getText(resultRaetDATA.columns[3]);
              if (currency_Raet != '' && currency_Raet != null) {
                sublist_Data.setSublistValue({
                  id: 'currency',
                  line: i,
                  value: currency_Raet
                });
              }
              var memo_Raet = result.getValue(resultRaetDATA.columns[4]);
              if (memo_Raet != '' && memo_Raet != null) {
                sublist_Data.setSublistValue({
                  id: 'memo',
                  line: i,
                  value: memo_Raet
                });
              }
              var account_Raet = result.getText(resultRaetDATA.columns[5]);
              if (account_Raet != '' && account_Raet != null) {
                sublist_Data.setSublistValue({
                  id: 'account',
                  line: i,
                  value: account_Raet
                });
              }
              var debit_Raet = result.getValue(resultRaetDATA.columns[6]);
              if (debit_Raet != '' && debit_Raet != null) {
                sublist_Data.setSublistValue({
                  id: 'debit',
                  line: i,
                  value: debit_Raet
                });
              }
              var credit_Raet = result.getValue(resultRaetDATA.columns[7]);
              if (credit_Raet != '' && credit_Raet != null) {
                sublist_Data.setSublistValue({
                  id: 'credit',
                  line: i,
                  value: credit_Raet
                });
              }
              var department_Raet = result.getText(resultRaetDATA.columns[8]);
              if (department_Raet != '' && department_Raet != null) {
                sublist_Data.setSublistValue({
                  id: 'department',
                  line: i,
                  value: department_Raet
                });
              }
              var class_Raet = result.getText(resultRaetDATA.columns[9]);
              if (class_Raet != '' && class_Raet != null) {
                sublist_Data.setSublistValue({
                  id: 'class',
                  line: i,
                  value: class_Raet
                });
              }
              var location_Raet = result.getText(resultRaetDATA.columns[10]);
              if (location_Raet != '' && location_Raet != null) {
                sublist_Data.setSublistValue({
                  id: 'location',
                  line: i,
                  value: location_Raet
                });
              }
              if (i == 649) {
                if (language == 'es') {
                  msjHtml = "<p style='font-size:16px; color: #6f6f6f;'><br>Para visualizar la lista de registros completos, consulte la búsqueda Raet Data.</p>";
                } else {
                  msjHtml = "<p style='font-size:16px; color: #6f6f6f;'><br>To view the complete list of records, check the Raet Data Search</p>";
                }
                return false;
              }
              i = i + 1;
              return true;
            }); // Fin Record "NS Raet Data"
            field_number.defaultValue = internalsID_Sublist;

            if (state == 1) {
              if (i != 0) {
                form.addSubmitButton({
                  label: 'Confirmar'
                });
                form.addButton({
                  id: 'btnCancelar',
                  label: 'Cancelar',
                  functionName: 'returnHome'
                });
              } else {
                form.addButton({
                  id: 'btnCancelar',
                  label: 'Nueva Búsqueda',
                  functionName: 'returnHome'
                });
              }
            } else { // state = 0

              if (language == 'es') {
                msjHtml = "<p style='font-size:16px; color: #6f6f6f;'><br>Existen registros generados para los filtros ingresados ¿Desea reemplazarlos?.</p>" + msjHtml;
              } else {
                msjHtml = "<p style='font-size:16px; color: #6f6f6f;'><br>There are generated records for the filters entered. Do you want to replace them?</p>" + msjHtml;
              }

              form.addSubmitButton({
                label: 'Reemplazar Registros'
              });
              form.addButton({
                id: 'btnCancelar',
                label: 'Cancelar',
                functionName: 'returnHome'
              });
            }

          } else { // state != 0 && state != 1

            if (state == 2) {

              // Creacion de Sublista - log de Journals
              var sublist_Data = form.addSublist({
                id: 'sublist_journals',
                type: ui.SublistType.STATICLIST,
                label: 'Journals Generados'
              });
              var fieldSub_Journal = sublist_Data.addField({
                id: 'journal',
                type: ui.FieldType.SELECT,
                source: 'transaction',
                label: 'Journal ID'
              });
              var fieldSub_ExternalID = sublist_Data.addField({
                id: 'externalid',
                type: ui.FieldType.TEXT,
                label: 'Memo'
              });

              var searchJournalsID = search.create({
                type: "customrecord_raet_data",
                filters: [
                  ["custrecord_raet_journal_id", "isnotempty", ""],
                  "AND",
                  ["custrecord_raet_period", "anyof", filterPeriod],
                  "AND",
                  ["custrecord_raet_subsidiary", "anyof", filterSubsidiary],
                  "AND",
                  ["custrecord_raet_state", "anyof", 2]
                ],
                columns: [search.createColumn({
                  name: "internalid",
                  join: "CUSTRECORD_RAET_JOURNAL_ID",
                  summary: "GROUP",
                  label: "Internal ID"
                }),
                search.createColumn({
                  name: "custrecord_raet_external_id",
                  summary: "GROUP",
                  sort: search.Sort.ASC,
                  label: "Raet External ID"
                })
                ]
              });
              var resultJournalsID = searchJournalsID.run();

              var i = 0;
              resultJournalsID.each(function (result) {
                var journalID = result.getValue(resultJournalsID.columns[0]);
                if (journalID != '' && journalID != null) {
                  sublist_Data.setSublistValue({
                    id: 'journal',
                    line: i,
                    value: journalID
                  });
                }
                var externalID = result.getValue(resultJournalsID.columns[1]);
                if (externalID != '' && externalID != null) {
                  sublist_Data.setSublistValue({
                    id: 'externalid',
                    line: i,
                    value: externalID
                  });
                }
                i = i + 1;
                return true;
              });

              form.addButton({
                id: 'btnCancelar',
                label: 'Nueva Búsqueda',
                functionName: 'returnHome'
              });

            } else { // state = ''
              form.addSubmitButton({
                label: 'Mostrar'
              });
              form.addResetButton({
                label: 'Cancelar'
              });
            }
          } // Fin else
        } else { // Si el Schedule esta procesando
          form.addButton({
            id: 'btnActualizar',
            label: 'Actualizar',
            functionName: 'actualizarPagina'
          });
        }

        if (msjHtml != '') {
          fieldHTML.defaultValue = msjHtml;
        } else {          
          fieldHTML.updateDisplayType({
            displayType: ui.FieldDisplayType.HIDDEN
          });
        }

        context.response.writePage(form);
        form.clientScriptModulePath = "./Raet_ClientIntegracion.js";

      } else { // method POS

        var state = context.request.parameters.custpage_field_state;
        var parameterState = '';
        var flagSchedule = true;

        if (state == '' || state == null) {

          // Validación de Registros existentes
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
            values: [context.request.parameters.custpage_field_acc_period]
          });
          if (featureSubs) {
            filtros[3] = search.createFilter({
              name: 'custrecord_raet_subsidiary',
              operator: 'anyof',
              values: [context.request.parameters.custpage_subsidiary]
            });
          }

          var searchRaetDATA = search.create({
            type: 'customrecord_raet_data',
            columns: ["internalid"],
            filters: filtros
          });

          var resultRaetDATA = searchRaetDATA.run().getRange({
            start: 0,
            end: 2
          });
          if (resultRaetDATA == null || resultRaetDATA.length == 0) { // Si no existen registros anteriores para los filtros ingresados
            parameterState = 1;
          } else {
            parameterState = 0;
            flagSchedule = false;
          }
        } else {
          if (state == 1) {
            parameterState = 2;
          } else { // state = 0;
            parameterState = 1;

            // Busqueda Record "NS Raet Generation Log" - Validacion de registros anteriores existentes para los filtros
            var filtros = new Array();
            filtros[0] = search.createFilter({
              name: 'isinactive',
              operator: 'is',
              values: ['F']
            });
            filtros[1] = search.createFilter({
              name: 'custrecord_raet_period_log',
              operator: 'anyof',
              values: [context.request.parameters.custpage_field_acc_period]
            });
            if (featureSubs) {
              filtros[2] = search.createFilter({
                name: 'custrecord_raet_subsidiary_log',
                operator: 'anyof',
                values: [context.request.parameters.custpage_subsidiary]
              });
            }
            var searchRaetLog = search.create({
              type: 'customrecord_raet_generation_log',
              columns: ["internalid"],
              filters: filtros
            });
            var resultRaetLog = searchRaetLog.run().getRange({
              start: 0,
              end: 2
            });
            if (resultRaetLog != null && resultRaetLog.length != 0) {
              var id = resultRaetLog[0].getValue({
                name: 'internalid'
              });
              record.delete({
                type: 'customrecord_raet_generation_log',
                id: id
              });
            }
          }
        }

        if (flagSchedule) { // ¿Llamar al schedule?

          generarLog(parameterState, context.request.parameters.custpage_field_acc_period, context.request.parameters.custpage_subsidiary)

          var scriptTask = task.create({
            taskType: task.TaskType.MAP_REDUCE,
            scriptId: 'customscript_raet_mapreduceintegracion',
            deploymentId: 'customdeploy_raet_mapreduceintegracion',
            params: {
              custscript_raet_subsidiary_mapred: context.request.parameters.custpage_subsidiary,
              custscript_raet_period_mapred: context.request.parameters.custpage_field_acc_period,
              custscript_raet_state_mapred: parameterState,
              custscript_raet_idlog_mapred: idLog
            }
          });
          scriptTask.submit();
        }

        redirect.toSuitelet({
          scriptId: 'customscript_raet_suiteletintegracion',
          deploymentId: 'customdeploy_raet_suiteletintegracion',
          parameters: {
            custscript_raet_subsidiary: context.request.parameters.custpage_subsidiary,
            custscript_raet_period: context.request.parameters.custpage_field_acc_period,
            custscript_raet_state: parameterState
          }
        });
      } // Fin Method Pos
    }

    // Generacion de Log en el record "NS Raet Generation Log"
    function generarLog(state, periodParameter, subsidiaryParameter) {
      // Buscar registro existente
      var filtros = new Array();
      filtros[0] = search.createFilter({
        name: 'isinactive',
        operator: 'is',
        values: ['F']
      });
      filtros[1] = search.createFilter({
        name: 'custrecord_raet_period_log',
        operator: 'anyof',
        values: periodParameter
      });
      if (featureSubs) {
        filtros[2] = search.createFilter({
          name: 'custrecord_raet_subsidiary_log',
          operator: 'anyof',
          values: subsidiaryParameter
        });
      }
      var searchRaetLog = search.create({
        type: 'customrecord_raet_generation_log',
        columns: ["internalid"],
        filters: filtros
      });

      var resultRaetLog = searchRaetLog.run().getRange({
        start: 0,
        end: 2
      });
      if (resultRaetLog != null && resultRaetLog.length != 0) {
        idLog = resultRaetLog[0].getValue({
          name: 'internalid'
        });
        record.submitFields({
          type: 'customrecord_raet_generation_log',
          id: idLog,
          values: {
            custrecord_raet_estatus_log: "Procesando..."
          },
          options: {
            enableSourcing: false,
            ignoreMandatoryFields: true
          }
        });
      } else {
        // Crear registro
        var newRecordLog = record.create({
          type: 'customrecord_raet_generation_log',
          isDynamic: true
        });
        newRecordLog.setValue({
          fieldId: 'custrecord_raet_period_log',
          value: periodParameter
        });
        newRecordLog.setValue({
          fieldId: 'custrecord_raet_subsidiary_log',
          value: subsidiaryParameter
        });
        newRecordLog.setValue({
          fieldId: 'custrecord_raet_estatus_log',
          value: "Procesando..."
        });
        idLog = newRecordLog.save();
      }
      return idLog;
    }

    return {
      onRequest: onRequest
    };
  });
