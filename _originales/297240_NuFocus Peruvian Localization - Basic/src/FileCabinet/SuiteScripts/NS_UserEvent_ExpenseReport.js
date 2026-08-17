/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 * @NModuleScope Public
 */

/*
  10/08/2022 (Richard Galvez)
  -< the "afterSubmit" function was changed. For the "Proceso Reporte Gastos Peru" flow now
     will updated two possibles Number ER, this case happens when the transaction is edit.
*/
define([
        'N/log',
        './NS Reporte de Gastos PE/NS_Library_AutomatedExpenses',
        './NS Reporte de Gastos PE/NS_Library_UpdateExRate',
        './NF Wht/NS_Library_WHT_Uret.Transaction',
        './NF Impuestos SuiteTax/NS_Library_SuiteTax.Uret',
        'N/ui/serverWidget',
        'N/runtime',
        './NS_Library_duplicado_compras.js'
    ],

    function (
        Log,
        ProcesoReporteDeGastosPE,
        NsModule,
        Wht_Flow,
        SuiteTaxEngine,
        serverWidget,
        runtime,
        validateER
    ) {

        function beforeLoad(scriptContext) {

            var mode = scriptContext.type;
            var recordContext = scriptContext.newRecord;
            var form = scriptContext.form;
            var userObj = runtime.getCurrentUser().getPreference({
                name: 'language'
            });
            addButton(userObj, form)

            if (SuiteTaxEngine.isSuiteTaxExpense(scriptContext)) {

                scriptContext.form.clientScriptModulePath = './Informe de gasto/NS_CLNT_AdicionCamposInformeGasto.js';
                scriptContext.form.addButton({
                    id: 'custpage_taxdetails_button',
                    label: 'Generate Tax Lines',
                    functionName: 'executeTaxDetails()'
                })
            }


            Wht_Flow.hideFields(form);
            Wht_Flow.updateStoreFields(recordContext);

            if (scriptContext.type == 'view' || scriptContext.type == 'edit') {
                //create an inline html field
                var hideField = scriptContext.form.addField({
                    id: 'custpage_hide_fields',
                    label: '1',
                    type: serverWidget.FieldType.INLINEHTML
                });

                var src = "";

                //hiding buttons
                src += 'jQuery("#custformbutton_customscript_ns_clnt_adi_camp_info_gasto_1").hide();';
                src += 'jQuery("#tdbody_custformbutton_customscript_ns_clnt_adi_camp_info_gasto_1").hide();';

                // default the 'src' data in the created inline html field
                hideField.defaultValue = "<script>jQuery(function($){require([], function(){" + src + ";})})</script>"


            }
            ProcesoReporteDeGastosPE.manageForm(mode, recordContext, form);

        }

        function beforeSubmit(scriptContext) {
            var mode = scriptContext.type;
            var newRecord = scriptContext.newRecord;
            
            if (['view', 'delete'].indexOf(mode) == -1) {
                NsModule.updateExpenseLinePE(newRecord);
            }

            if (scriptContext.type == 'delete') return;
            Wht_Flow.expense(scriptContext.newRecord);
            if (runtime.executionContext != 'USERINTERFACE') {
              try {
                if (mode == 'create' || mode == 'edit' || mode == 'copy') {
                    var lines = newRecord.getLineCount('expense')
                    for (var i = 0; i < lines; i++) {
                        var serie = newRecord.getSublistValue({
                            sublistId: 'expense',
                            fieldId: 'custcol_ns_serie_cxp',
                            line: i
                        });
                        var numCorrelativo = newRecord.getSublistValue({
                            sublistId: 'expense',
                            fieldId: 'custcol_ns_num_correlativo',
                            line: i
                        });
                        var documentType = newRecord.getSublistValue({
                            sublistId: 'expense',
                            fieldId: 'custcol_ns_document_type',
                            line: i
                        });
                        var vendor = newRecord.getSublistValue({
                            sublistId: 'expense',
                            fieldId: 'custcol_ns_vendor',
                            line: i
                        });

                        var respuesta = validateER.validateExpense(newRecord.type, newRecord.id, documentType, serie, numCorrelativo, vendor, mode)
                        log.debug('respuesta CLNT', respuesta)
                        if (respuesta.error) {
                            //alert(respuesta.message)
                            throw respuesta.message
                        } 
                    }

                }

            } catch (e) {
                log.error('NS - Error - saveRecord', e);
                throw ('NS - Error - saveRecord', e)
            }
            }
            
            //          WhtFlow.expense(newRecord);
        }

        function afterSubmit(scriptContext) {

            try {
                if (scriptContext.type != 'delete') {
                    var transactionId = scriptContext.newRecord.id;
                    var subsidiary = scriptContext.newRecord.getValue('subsidiary');
                    var report = scriptContext.newRecord.getValue('custbody_ns_report_type');
                    if (ProcesoReporteDeGastosPE.subsidiaryIsAvailable(subsidiary)) {

                        if (ProcesoReporteDeGastosPE.theReporthasEnableFlow(report)) {
                            if (scriptContext.oldRecord)
                                ProcesoReporteDeGastosPE.saveExpenseInTheNumberER(scriptContext.oldRecord);

                            ProcesoReporteDeGastosPE.saveExpenseInTheNumberER(scriptContext.newRecord);
                        }
                    }
                }
                if (SuiteTaxEngine.isSuiteTaxExpense(scriptContext)) {
                    SuiteTaxEngine.addExpenseReportTaxDetails(scriptContext);
                }

            } catch (err) {
                Log.error('afterSubmit.ProcesodeGastosPe', err);
            }

        }

        function addButton(userObj, form) {
            if (userObj == 'en') {
                form.addButton({
                    id: 'custpage_suiteletbutton',
                    label: 'Create Number',
                    functionName: 'buttonfxn'
                });
                form.clientScriptModulePath = './Informe de gasto/NS_CLNT_AdicionCamposInformeGasto.js';
            } else if (userObj == 'en_US') {
                form.addButton({
                    id: 'custpage_suiteletbutton',
                    label: 'Create Number',
                    functionName: 'buttonfxn'
                });
                form.clientScriptModulePath = './Informe de gasto/NS_CLNT_AdicionCamposInformeGasto.js';
            } else if (userObj == 'es_ES') {
                form.addButton({
                    id: 'custpage_suiteletbutton',
                    label: 'Crear Número',
                    functionName: 'buttonfxn'
                });
                form.clientScriptModulePath = './Informe de gasto/NS_CLNT_AdicionCamposInformeGasto.js';
            } else if (userObj == 'es_AR') {
                form.addButton({
                    id: 'custpage_suiteletbutton',
                    label: 'Crear Número',
                    functionName: 'buttonfxn'
                });
                form.clientScriptModulePath = './Informe de gasto/NS_CLNT_AdicionCamposInformeGasto.js';
            }
        }

        return {
            beforeLoad: beforeLoad,
            beforeSubmit: beforeSubmit,
            afterSubmit: afterSubmit
        };

    });