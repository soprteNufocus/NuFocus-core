/**
 * @NApiVersion 2.x
 * @NScriptType WorkflowActionScript
 */
define(['N/runtime', 'N/record', 'N/search'],

    function (runtime, record, search) {

        function onAction(scriptContext) {

            try {

                var newRecord = scriptContext.newRecord;
                var recordId = newRecord.id;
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
                    columns: ['internalid', 'custrecord_nf_det_subsidiaria', 'custrecord_nf_det_periodo_contable', 'custrecord_nf_det_cta_contable', 'custrecord_nf_det_clase', 'custrecord_nf_det_departamento', 'custrecord_nf_det_ubicacion', 'custrecord_nf_det_monto', 'custrecord_nf_det_estado', 'custrecord_nf_det_ppto_disponible']
                });
                var resultSearchDet = searchDet.run().getRange({
                    start: 0,
                    end: 1000
                });

                if (resultSearchDet != null && resultSearchDet.length > 0) {

                    var estPartidas = new Array();
                    var x = 0;
                    var montComprometidos = new Array();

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
                        var estadoBefore = resultSearchDet[i].getValue({
                            name: 'custrecord_nf_det_estado'
                        });
                        var pptoDisponibleBefore = resultSearchDet[i].getValue({
                            name: 'custrecord_nf_det_ppto_disponible'
                        });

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

                            if (subsidiaria == subsidiariaAsignado && periodo == periodoAsignado && ctaContable == ctaContableAsignado && clase == claseAsignado && departamento == departamentoAsignado && ubicacion == ubicacionAsignado) {
                                montoAsignado = result.getValue(resulPpto.columns[8]);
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

                            if (subsidiaria == subsidiariaEjec && periodo == periodoEjec && ctaContable == ctaContableEjec && clase == claseEjec && departamento == departamentoEjec && ubicacion == ubicacionEjec) {
                                montoEjec = result.getValue(resulPptoEjec.columns[6]);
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

                            if (subsidiaria == subsidiariaComp && periodo == periodoComp && ctaContable == ctaContableComp && clase == claseComp && departamento == departamentoComp && ubicacion == ubicacionComp) {
                                montoComp = result.getValue(resulPptoComp.columns[6]);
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

                        // Si estado es diferente de vacío y diferente al estado inicial
                        if (pptoDisponible < 0) {
                            pptoDisponible = 0;
                        }
                        if (estado != '' && estado != null && estado != 0 && (estado != estadoBefore || pptoDisponible != pptoDisponibleBefore)) {
                            estPartidas[x] = internalid + ',' + estado + ',' + pptoDisponible;
                            x = x + 1;
                        }
                        montComprometidos[i] = pptoDisponible;
                    } // Fin For partidas

                    // Actualizacion del campo Estado de presupuesto de la Transaccion

                    if (estadoTrans == 0) {
                        estadoTrans = 3;
                    }

                    switch (estadoTrans) {
                        case 2: // Todas las partidas deben tener estado Comprometido
                            if (resultSearchDet != null && resultSearchDet.length > 0) {
                                for (var i = 0; i < resultSearchDet.length; i++) {
                                    var internalid = resultSearchDet[i].getValue({
                                        name: 'internalid'
                                    });
                                    record.submitFields({
                                        type: 'customrecord_nf_detalle_transaccion',
                                        id: internalid,
                                        values: {
                                            custrecord_nf_det_estado: 1,
                                            custrecord_nf_det_ppto_disponible: parseFloat(montComprometidos[i])
                                        }
                                    });
                                }
                            }
                            break;
                        case 3: // Las partidas que cambiaron de estado deben actualizarse
                            if (estPartidas != null && estPartidas.length > 0) {
                                for (var i = 0; i < estPartidas.length; i++) {
                                    var a = estPartidas[i].split(',');
                                    record.submitFields({
                                        type: 'customrecord_nf_detalle_transaccion',
                                        id: parseInt(a[0]),
                                        values: {
                                            custrecord_nf_det_estado: parseInt(a[1]),
                                            custrecord_nf_det_ppto_disponible: parseFloat(a[2])
                                        }
                                    });
                                }
                            }
                            break;
                    }
                    var estadoTransBefore = newRecord.getValue({
                        fieldId: 'custbody_nf_estado_ppto'
                    });
                    if (estadoTrans != estadoTransBefore) {
                        newRecord.setValue({
                            fieldId: 'custbody_nf_estado_ppto',
                            value: estadoTrans
                        });
                    }
                }


            } catch (e) {
                log.error('NS - Error - onAction', e);
            }

            return true;
        }

        return {
            onAction: onAction
        }
    });
