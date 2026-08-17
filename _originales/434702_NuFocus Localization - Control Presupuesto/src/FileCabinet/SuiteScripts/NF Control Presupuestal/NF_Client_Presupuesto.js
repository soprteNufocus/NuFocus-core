/**
 *@NApiVersion 2.x
 *@NScriptType ClientScript
 */
define(['N/runtime', 'N/record', 'N/search'],

    function (runtime, record, search) {

        var userObj = runtime.getCurrentUser();
        var language = userObj.getPreference({
            name: "LANGUAGE"
        });
        var language = language.substring(0, 2);

        function validateLine(context) {

            try {

                var currentRecord = context.currentRecord;
                var sublistId = context.sublistId;

                if (sublistId == 'recmachcustrecord_ns_enlace_nf') {

                    var nItems = currentRecord.getLineCount({
                        sublistId: sublistId
                    });

                    if (nItems > 0) {

                        var vigente = currentRecord.getCurrentSublistValue({
                            sublistId: sublistId,
                            fieldId: 'custrecord_nf_pptovigente1'
                        });
                        if (vigente == 'F' || vigente == false) {
                            return true;
                        }

                        var iCurrent = currentRecord.getCurrentSublistIndex({
                            sublistId: sublistId
                        });
                        var subsidiaria = currentRecord.getCurrentSublistValue({
                            sublistId: sublistId,
                            fieldId: 'custrecord_nf_subsi'
                        });
                        var periodo = currentRecord.getCurrentSublistValue({
                            sublistId: sublistId,
                            fieldId: 'custrecord_nf_periodoppto'
                        });
                        var cuenta = currentRecord.getCurrentSublistValue({
                            sublistId: sublistId,
                            fieldId: 'custrecord_nf_pptocta'
                        });
                        var clase = currentRecord.getCurrentSublistValue({
                            sublistId: sublistId,
                            fieldId: 'custrecord_nf_clase'
                        });
                        var departamento = currentRecord.getCurrentSublistValue({
                            sublistId: sublistId,
                            fieldId: 'custrecord_nf_departamento'
                        });
                        var ubicacion = currentRecord.getCurrentSublistValue({
                            sublistId: sublistId,
                            fieldId: 'custrecord_nf_ubicacion'
                        });

                        for (var i = 0; i < nItems; i++) {

                            if (i == iCurrent) {
                                continue;
                            }

                            var vigenteAux = currentRecord.getSublistValue({
                                sublistId: sublistId,
                                fieldId: 'custrecord_nf_pptovigente1',
                                line: i
                            });
                            if (vigenteAux == 'F' || vigenteAux == false) {
                                continue;
                            }

                            var subsidiariaAux = currentRecord.getSublistValue({
                                sublistId: sublistId,
                                fieldId: 'custrecord_nf_subsi',
                                line: i
                            });
                            var periodoAux = currentRecord.getSublistValue({
                                sublistId: sublistId,
                                fieldId: 'custrecord_nf_periodoppto',
                                line: i
                            });
                            var cuentaAux = currentRecord.getSublistValue({
                                sublistId: sublistId,
                                fieldId: 'custrecord_nf_pptocta',
                                line: i
                            });
                            var claseAux = currentRecord.getSublistValue({
                                sublistId: sublistId,
                                fieldId: 'custrecord_nf_clase',
                                line: i
                            });
                            var departamentoAux = currentRecord.getSublistValue({
                                sublistId: sublistId,
                                fieldId: 'custrecord_nf_departamento',
                                line: i
                            });
                            var ubicacionAux = currentRecord.getSublistValue({
                                sublistId: sublistId,
                                fieldId: 'custrecord_nf_ubicacion',
                                line: i
                            });

                            if (subsidiaria == subsidiariaAux && periodo == periodoAux && cuenta == cuentaAux && clase == claseAux && departamento == departamentoAux && ubicacion == ubicacionAux) {
                                if (language == 'es') {
                                    alert('Ya existe un presupuesto vigente para esta partida');
                                } else {
                                    alert('There is already an active budget for this departure');
                                }
                                return false;
                            }
                        }
                    }
                }
            } catch (e) {
                log.error('NS - validateLine', e);
            }
            return true;
        }

        return {
            validateLine: validateLine
        }
    });
