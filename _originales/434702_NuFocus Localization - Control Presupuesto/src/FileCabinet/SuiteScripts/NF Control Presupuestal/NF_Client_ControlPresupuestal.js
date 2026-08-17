/**
 *@NApiVersion 2.x
 *@NScriptType ClientScript
 */
define(['N/runtime', 'N/currentRecord', 'N/record', 'N/search'],

    function (runtime, currentRecord, record, search) {

        var mode = "";
        var userObj = runtime.getCurrentUser();
        var language = userObj.getPreference({
            name: "LANGUAGE"
        });
        var language = language.substring(0, 2);

        function pageInit(context) {

            try {
                mode = context.mode;
                var recordObj = context.currentRecord;

                if (mode == 'create' || mode == 'copy') {
                    var trandate = recordObj.getText({
                        fieldId: 'trandate'
                    });
                    if (trandate != '' && trandate != null) {
                        busquedaPeriodo(trandate, recordObj);
                    }
                }
            } catch (error) {
                log.error('NS - Error - pageInit', error);
            }

            return true;
        }

        function postSourcing(context) {

            try {
                var recordObj = context.currentRecord;
                var fieldId = context.fieldId;

                if (fieldId == 'trandate') {

                    if (mode != 'create' && mode != 'edit' && mode != 'copy') {
                        return true;
                    }

                    var trandate = recordObj.getText({
                        fieldId: 'trandate'
                    });
                    if (trandate != '' && trandate != null) {
                        busquedaPeriodo(trandate, recordObj);
                    }
                }
            } catch (error) {
                log.error('NS - Error - postSourcing', error);
            }

            return true;
        }

        function saveRecord(context) {

            try {
                if (mode == "edit" || mode == "copy") {
                    var recordObj = context.currentRecord;

                    var estadoPresupuesto = recordObj.getValue({
                        fieldId: 'custbody_nf_estado_ppto'
                    });
                    if (estadoPresupuesto != '' && estadoPresupuesto != null) {
                        recordObj.setValue({
                            fieldId: 'custbody_nf_estado_ppto',
                            value: ''
                        });
                    }
                    var mensajePresupuesto = recordObj.getValue({
                        fieldId: 'custbody_nf_msjppto'
                      });
                      if (mensajePresupuesto != '' && mensajePresupuesto != null) {
                        recordObj.setValue({
                          fieldId: 'custbody_nf_msjppto',
                          value: ''
                        })
                      }
                }
            } catch (error) {
                log.error('NS - Error - saveRecord', error);
            }
            return true;
        }

        function busquedaPeriodo(trandate, recordObj) {
            try {

                var filtros = new Array();
                filtros[0] = search.createFilter({
                    name: 'isinactive',
                    operator: 'is',
                    values: ['F']
                });
                filtros[1] = search.createFilter({
                    name: 'isyear',
                    operator: 'is',
                    values: ['F']
                });
                filtros[2] = search.createFilter({
                    name: 'isquarter',
                    operator: 'is',
                    values: ['F']
                });
                filtros[3] = search.createFilter({
                    name: 'startdate',
                    operator: 'onorbefore',
                    values: [trandate]
                });
                filtros[4] = search.createFilter({
                    name: 'enddate',
                    operator: 'onorafter',
                    values: [trandate]
                });
                var searchPeriod = search.create({
                    type: "accountingperiod",
                    filters: filtros,
                    columns: ['internalid']
                });
                var resultSearchPeriod = searchPeriod.run().getRange({
                    start: 0,
                    end: 10
                });

                var blnPeriod = false;
                if (resultSearchPeriod.length > 0) {
                    idPeriod = resultSearchPeriod[0].getValue({
                        name: 'internalid'
                    });
                    recordObj.setValue({
                        fieldId: 'custbody_nf_postingperiod',
                        value: idPeriod
                    });
                    blnPeriod = true;
                }

                if (blnPeriod == false) {
                    recordObj.setValue({
                        fieldId: 'custbody_nf_postingperiod',
                        value: ''
                    });
                }

            } catch (error) {
                log.error('NS - Error - busquedaPeriodo', error);
            }
        }

        function validarPpto() {
            try {

                var recordObj = currentRecord.get();
                var recordId = recordObj.id;
                var recordType = recordObj.type;
                var estadoTrans = 0;

                // Busqueda del record NF - Detalle de Transaccion
                var filterTranid = search.createFilter({
                    name: 'custrecord_nf_det_transaccionrelacionada',
                    operator: search.Operator.IS,
                    values: [recordId]
                });
                var searchDet = search.create({
                    type: 'customrecord_nf_detalle_transaccion',
                    filters: [filterTranid],
                    columns: ['internalid', 'custrecord_nf_det_subsidiaria', 'custrecord_nf_det_periodo_contable', 'custrecord_nf_det_cta_contable', 'custrecord_nf_det_clase', 'custrecord_nf_det_departamento', 'custrecord_nf_det_ubicacion', 'custrecord_nf_det_monto']
                });
                var resultSearchDet = searchDet.run().getRange({
                    start: 0,
                    end: 1000
                });

                if (resultSearchDet != null && resultSearchDet.length > 0) {

                    // Busqueda NF - Presupuesto
                    var searchPpto = search.load({
                        id: 'customsearch_nf_presupuesto'
                    });
                    var resulPpto = searchPpto.run();

                    // Busqueda NF - Presupuesto Ejecutado
                    var searchPptoEjec = search.load({
                        id: 'customsearch_nf_ppto_ejecutado'
                    });
                    var resulPptoEjec = searchPptoEjec.run();

                    // Busqueda NF - Presupuesto Comprometido
                    var searchPptoComp = search.load({
                        id: 'customsearch_nf_ppto_comprometido'
                    });
                    var resulPptoComp = searchPptoComp.run();

                    for (var i = 0; i < resultSearchDet.length; i++) {
                        var internalid = resultSearchDet[i].getValue({
                            name: 'internalid'
                        });
                        var subsidiaria = resultSearchDet[i].getValue({
                            name: 'custrecord_nf_det_subsidiaria'
                        });
                        var periodo = resultSearchDet[i].getValue({
                            name: 'custrecord_nf_det_periodo_contable'
                        });
                        var ctaContable = resultSearchDet[i].getValue({
                            name: 'custrecord_nf_det_cta_contable'
                        });
                        var clase = resultSearchDet[i].getValue({
                            name: 'custrecord_nf_det_clase'
                        });
                        var departamento = resultSearchDet[i].getValue({
                            name: 'custrecord_nf_det_departamento'
                        });
                        var ubicacion = resultSearchDet[i].getValue({
                            name: 'custrecord_nf_det_ubicacion'
                        });
                        var monto = resultSearchDet[i].getValue({
                            name: 'custrecord_nf_det_monto'
                        });
                        console.log(internalid + ": subsidiaria " + subsidiaria + " - periodo " + periodo + " - ctaContable " + ctaContable + " - clase " + clase + " - departamento " + departamento + " - ubicacion " + ubicacion);

                        var montoAsignado = 0;
                        var blnAsignado = false;
                        var montoComp = 0;
                        var montoEjec = 0;

                        // Iteracion de Busqueda NF - Presupuesto
                        resulPpto.each(function (result) {
                            var subsidiariaAsignado = result.getValue(resulPpto.columns[2]);
                            var periodoAsignado = result.getValue(resulPpto.columns[3]);
                            var ctaContableAsignado = result.getValue(resulPpto.columns[4]);
                            var claseAsignado = result.getValue(resulPpto.columns[5]);
                            var departamentoAsignado = result.getValue(resulPpto.columns[6]);
                            var ubicacionAsignado = result.getValue(resulPpto.columns[7]);

                            console.log("subsidiariaAsignado " + subsidiariaAsignado + " - periodoAsignado " + periodoAsignado + " - ctaContableAsignado " + ctaContableAsignado + " - claseAsignado " + claseAsignado + " - departamentoAsignado " + departamentoAsignado + " - ubicacionAsignado " + ubicacionAsignado);

                            if (subsidiaria == subsidiariaAsignado && periodo == periodoAsignado && ctaContable == ctaContableAsignado && clase == claseAsignado && departamento == departamentoAsignado && ubicacion == ubicacionAsignado) {
                                montoAsignado = result.getValue(resulPpto.columns[8]);
                                console.log("montoAsignado", montoAsignado);
                                blnAsignado = true;
                                return false;
                            }

                            return true;
                        });

                        // Iteración de Busqueda NF - Presupuesto Ejecutado
                        resulPptoEjec.each(function (result) {
                            var subsidiariaEjec = result.getValue(resulPptoEjec.columns[0]);
                            var periodoEjec = result.getValue(resulPptoEjec.columns[1]);
                            var ctaContableEjec = result.getValue(resulPptoEjec.columns[2]);
                            var claseEjec = result.getValue(resulPptoEjec.columns[3]);
                            var departamentoEjec = result.getValue(resulPptoEjec.columns[4]);
                            var ubicacionEjec = result.getValue(resulPptoEjec.columns[5]);

                            console.log("subsidiariaEjec " + subsidiariaEjec + " - periodoEjec " + periodoEjec + " - ctaContableEjec " + ctaContableEjec + " - claseEjec " + claseEjec + " - departamentoEjec " + departamentoEjec + " - ubicacionEjec " + ubicacionEjec);                            
                            if (subsidiaria == subsidiariaEjec && periodo == periodoEjec && ctaContable == ctaContableEjec && clase == claseEjec && departamento == departamentoEjec && ubicacion == ubicacionEjec) {
                                montoEjec = result.getValue(resulPptoEjec.columns[6]);
                                console.log("montoEjec", montoEjec);
                                return false;
                            }

                            return true;
                        });

                        // Iteración de Busqueda NF - Presupuesto Comprometido
                        resulPptoComp.each(function (result) {
                            var subsidiariaComp = result.getValue(resulPptoComp.columns[0]);
                            var periodoComp = result.getValue(resulPptoComp.columns[1]);
                            var ctaContableComp = result.getValue(resulPptoComp.columns[2]);
                            var claseComp = result.getValue(resulPptoComp.columns[3]);
                            var departamentoComp = result.getValue(resulPptoComp.columns[4]);
                            var ubicacionComp = result.getValue(resulPptoComp.columns[5]);

                            console.log("subsidiariaComp " + subsidiariaComp + " - periodoComp " + periodoComp + " - ctaContableComp " + ctaContableComp + " - claseComp " + claseComp + " - departamentoComp " + departamentoComp + " - ubicacionComp " + ubicacionComp);                            
                            if (subsidiaria == subsidiariaComp && periodo == periodoComp && ctaContable == ctaContableComp && clase == claseComp && departamento == departamentoComp && ubicacion == ubicacionComp) {
                                montoComp = result.getValue(resulPptoComp.columns[6]);
                                console.log("montoEjec", montoEjec);
                                return false;
                            }

                            return true;
                        });

                        var estado = 3; // Pendiente presupuesto
                        var montoDisponible = 0;
                        var pptoDisponible = 0;

                        if (blnAsignado != false) {
                            var montoAux = parseFloat(montoAsignado) - parseFloat(parseFloat(montoEjec) + parseFloat(montoComp));
                            pptoDisponible = parseFloat(parseFloat(montoAux).toFixed(2));
                            montoAux = parseFloat(pptoDisponible) - parseFloat(monto);
                            montoDisponible = parseFloat(parseFloat(montoAux).toFixed(2));
                            if (montoDisponible >= 0) {
                                estado = 2; // Disponible
                            } else {
                                estado = 3; // Pendiente presupuesto
                            }
                        }

                        if (estadoTrans != 3) {
                            estadoTrans = estado;
                        }

                        // Actualización de estado por partida
                        if (estado != '' && estado != null && estado != 0) {
                            if (pptoDisponible < 0) {
                                pptoDisponible = 0;
                            }
                            record.submitFields({
                                type: 'customrecord_nf_detalle_transaccion',
                                id: internalid,
                                values: {
                                    custrecord_nf_det_ppto_disponible: pptoDisponible,
                                    custrecord_nf_det_estado: estado
                                }
                            });
                        }
                    } // Fin For partidas

                    // Actualizacion del campo Estado de presupuesto de la Transaccion
                    if (estadoTrans == 0) {
                        estadoTrans = 3;
                    }
                    record.submitFields({
                        type: recordType,
                        id: recordId,
                        values: {
                            custbody_nf_estado_ppto: estadoTrans
                        }
                    });

                    if (language == 'es') {
                        alert('La validación del presupuesto ha sido realizada.');
                    } else {
                        alert('The budget validation has been performed.');
                    }
                    location.reload();

                } // Fin if partidas

            } catch (error) {
                if (language == 'es') {
                    alert('Se produjo un error inesperado al realizar la validación del presupuesto.');
                } else {
                    alert('There was an unexpected error while performing budget validation.');
                }
                console.log('NS - Error - validarPpto ' + error);
            }
        }

        return {
            pageInit: pageInit,
            postSourcing: postSourcing,
            saveRecord: saveRecord,
            validarPpto: validarPpto
        }
    });