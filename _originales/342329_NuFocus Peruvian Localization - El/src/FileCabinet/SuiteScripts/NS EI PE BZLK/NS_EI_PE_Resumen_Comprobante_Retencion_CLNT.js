/* = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = =\
||   This script for customer center (Time)                     ||
||                                                              ||
||  File Name: NS_EI_PE_Resumen_Comprobante_Retencion_CLNT.js   ||
||                                                              ||
||  Version Date         Author        Remarks                  ||
||  2.0     Oct 12 2022  NuFocus    Use Script 2.0              ||
 \= = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = */
/**
 * @NApiVersion 2.x
 * @NScriptType ClientScript
 * @NModuleScope Public
 */
define(["N/search"],

    function(search) {

        function fieldChanged(scriptContext) {

            var rec = scriptContext.currentRecord;
            var fieldName = scriptContext.fieldId;
            var subsi_value = rec.getValue({
                fieldId: 'custpage_subsi'
            })
            /*var docStatus_value = rec.getValue({
                fieldId: 'custpage_docstatus'
            })
            var docType_value = rec.getValue({
                fieldId: 'custpage_doctype'
            })*/
            var start_value = rec.getText({
                fieldId: 'custpage_start_date'
            })
            var end_value = rec.getText({
                fieldId: 'custpage_end_date'
            })
            var url = window.location.toString();

            try {
                if (fieldName === 'custpage_subsi') {
                    url = url.split('&subsi')[0] + '&subsi=' + subsi_value;
                    if (subsi_value != '' && subsi_value != null) {
                        url += '&doc=';
                    } else {
                        url = url.split('&subsi')[0] + '&subsi=&doc=';
                    }
                    url += '&start=&end=&status=';
                    setWindowChanged(window, false);
                    window.location.href = url;
                }

                /*if (fieldName === 'custpage_doctype') {
                    url = url.split('&doc')[0] + '&doc=' + docType_value;
                    url += '&start=' + start_value + '&end=' + end_value;
                    setWindowChanged(window, false);
                    window.location.href = url;
                }*/

                if (fieldName === 'custpage_start_date') {
                    url = url.split('&start')[0] + '&start=' + start_value;
                    url += '&end=' + end_value;
                    setWindowChanged(window, false);
                    window.location.href = url;
                }

                if (fieldName === 'custpage_end_date') {
                    url = url.split('&end')[0] + '&end=' + end_value;
                    setWindowChanged(window, false);
                    window.location.href = url;
                }

                /*if (fieldName === 'custpage_docstatus') {
                    url = url.split('&status')[0] + '&status=' + docStatus_value;
                    url += '&start=' + start_value + '&end=' + end_value;
                    setWindowChanged(window, false);
                    window.location.href = url;
                }*/
            } catch (e) {
                alert('Error FieldChanged: ' + e);
            }
        }

        function saveRecord() {
            // confirmar = confirm('Desea ejecutar la consulta?');
           /* confirmar = confirm('¿Desea enviar el resumen diario para los comprobantes seleccionados?');
            if (confirmar) return true;
            else return false;*/
          return true;
        }

        /*function idCountry(p_country) {
            switch (p_country) {
                case 'PE':
                    retorno = '174';
                    break;
                default:
                    retorno = '-1';
                    break;
            }
            return retorno;
        }*/

        return {
            fieldChanged: fieldChanged,
            saveRecord: saveRecord
        };

    });
