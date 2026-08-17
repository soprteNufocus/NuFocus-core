/**
 *@NApiVersion 2.x
 *@NScriptType ScheduledScript
 */
define(['N/search', 'N/record', 'N/runtime', 'N/task', 'N/format'],
    function (search, record, runtime, task, format) {

        var scriptObj = runtime.getCurrentScript();

        function execute(context) {

            try {

                var i = 0;
                var fecha = new Date();

                var cadenaFecha = format.parse({
                    value: fecha,
                    type: format.Type.DATETIME
                });

                // Filtros Ingresados
                var pptoVigNumber = runtime.getCurrentScript().getParameter({
                    name: 'custscript_nf_rpt_ppto_vigente_schdl'
                });
                var pptoVig = false;
                if (pptoVigNumber == 1) {
                    pptoVig = true;
                }
                //log.error("pptoVigNumber - pptoVig", pptoVigNumber + ' - ' + pptoVig);

                var presupuesto = runtime.getCurrentScript().getParameter({
                    name: 'custscript_nf_rpt_presupuesto_schdl'
                });
                var subsidiaria = runtime.getCurrentScript().getParameter({
                    name: 'custscript_nf_rpt_subsidiaria_schdl'
                });
                var periodo = runtime.getCurrentScript().getParameter({
                    name: 'custscript_nf_rpt_periodo_schdl'
                });
                var departamento = runtime.getCurrentScript().getParameter({
                    name: 'custscript_nf_rpt_departamento_schdl'
                });
                var clase = runtime.getCurrentScript().getParameter({
                    name: 'custscript_nf_rpt_clase_schdl'
                });
                var location = runtime.getCurrentScript().getParameter({
                    name: 'custscriptcustscript_nf_rpt_ubic_schdl'
                });
                var cuenta = runtime.getCurrentScript().getParameter({
                    name: 'custscript_nf_rpt_cuenta_contable_schdl'
                });
                var firstLine = runtime.getCurrentScript().getParameter({
                    name: 'custscript_nf_rpt_first_line_schdl'
                });
                var lastLine = runtime.getCurrentScript().getParameter({
                    name: 'custscriptnf_rpt_last_line_schdl'
                });

                if (lastLine == null || lastLine == '') {
                    firstLine = 0;
                    lastLine = 400;
                }

                //log.error("filtros", "pptoVig " + pptoVig + " - presupuesto " + presupuesto + " - subsidiaria " + subsidiaria + " - periodo " + periodo + " - departamento " + departamento + " - clase " + clase + " - location " + location + " - cuenta " + cuenta);

                // Busqueda NF - Presupuesto
                var searchPpto = search.load({
                    id: 'customsearch_nf_presupuesto'
                });
                var resultPpto = searchPpto.run().getRange({
                    start: firstLine,
                    end: lastLine
                });

                // Busqueda NF - Presupuesto Ejecutado
                var searchPptoEjec = search.load({
                    id: 'customsearch_nf_ppto_ejecutado'
                });
                var resultPptoEjec = searchPptoEjec.run();

                // Busqueda NF - Presupuesto Comprometido
                var searchPptoComp = search.load({
                    id: 'customsearch_nf_ppto_comprometido'
                });
                var resultPptoComp = searchPptoComp.run();

                for (i = 0; i < resultPpto.length; i++) {

                    var nombrePptoAsignado = resultPpto[i].getValue(searchPpto.columns[0]);
                    var idPartidaAsignado = resultPpto[i].getValue(searchPpto.columns[1]);
                    var pptoVigenteAsignado = resultPpto[i].getValue(searchPpto.columns[12]);
                    var subsidiariaAsignado = resultPpto[i].getValue(searchPpto.columns[2]);
                    var periodoAsignado = resultPpto[i].getValue(searchPpto.columns[3]);
                    var ctaContableAsignado = resultPpto[i].getValue(searchPpto.columns[4]);
                    var claseAsignado = resultPpto[i].getValue(searchPpto.columns[5]);
                    var departamentoAsignado = resultPpto[i].getValue(searchPpto.columns[6]);
                    var locationAsignado = resultPpto[i].getValue(searchPpto.columns[7]);
                    var pptoAsignado = resultPpto[i].getValue(searchPpto.columns[8]);

                    //log.error("subsidiariaAsignado " + subsidiariaAsignado + " - periodoAsignado " + periodoAsignado + " - ctaContableAsignado " + ctaContableAsignado + " - claseAsignado " + claseAsignado + " - departamentoAsignado " + departamentoAsignado + " - locationAsignado " + locationAsignado);

                    if (pptoVig == pptoVigenteAsignado && (presupuesto == -1 || presupuesto == nombrePptoAsignado) && (subsidiaria == -1 || subsidiaria == subsidiariaAsignado) && (periodo == -1 || periodo == periodoAsignado) && (departamento == -1 || departamento == departamentoAsignado) && (clase == -1 || clase == claseAsignado) && (location == -1 || location == locationAsignado) && (cuenta == null || cuenta == -1 || cuenta == ctaContableAsignado)) {

                        var montoEjec = 0;
                        var montoComp = 0;
                        var montoDisponible = 0;

                        // Iteración de Busqueda NF - Presupuesto Ejecutado
                        resultPptoEjec.each(function (result) {
                            var subsidiariaEjec = result.getValue(resultPptoEjec.columns[0]);
                            var periodoEjec = result.getValue(resultPptoEjec.columns[1]);
                            var ctaContableEjec = result.getValue(resultPptoEjec.columns[2]);
                            var claseEjec = result.getValue(resultPptoEjec.columns[3]);
                            var departamentoEjec = result.getValue(resultPptoEjec.columns[4]);
                            var ubicacionEjec = result.getValue(resultPptoEjec.columns[5]);

                            //log.error("subsidiariaEjec " + subsidiariaEjec + " - periodoEjec " + periodoEjec + " - ctaContableEjec " + ctaContableEjec + " - claseEjec " + claseEjec + " - departamentoEjec " + departamentoEjec + " - ubicacionEjec " + ubicacionEjec);
                            if (subsidiariaAsignado == subsidiariaEjec && periodoAsignado == periodoEjec && ctaContableAsignado == ctaContableEjec && claseAsignado == claseEjec && departamentoAsignado == departamentoEjec && locationAsignado == ubicacionEjec) {
                                montoEjec = result.getValue(resultPptoEjec.columns[6]);
                                return false;
                            }

                            return true;
                        });

                        // Iteración de Busqueda NF - Presupuesto Comprometido
                        resultPptoComp.each(function (result) {
                            var subsidiariaComp = result.getValue(resultPptoComp.columns[0]);
                            var periodoComp = result.getValue(resultPptoComp.columns[1]);
                            var ctaContableComp = result.getValue(resultPptoComp.columns[2]);
                            var claseComp = result.getValue(resultPptoComp.columns[3]);
                            var departamentoComp = result.getValue(resultPptoComp.columns[4]);
                            var ubicacionComp = result.getValue(resultPptoComp.columns[5]);

                            //log.error("subsidiariaComp " + subsidiariaComp + " - periodoComp " + periodoComp + " - ctaContableComp " + ctaContableComp + " - claseComp " + claseComp + " - departamentoComp " + departamentoComp + " - ubicacionComp " + ubicacionComp);
                            if (subsidiariaAsignado == subsidiariaComp && periodoAsignado == periodoComp && ctaContableAsignado == ctaContableComp && claseAsignado == claseComp && departamentoAsignado == departamentoComp && locationAsignado == ubicacionComp) {
                                montoComp = result.getValue(resultPptoComp.columns[6]);
                                return false;
                            }

                            return true;
                        });

                        montoComp = parseFloat(montoComp);
                        montoEjec = parseFloat(montoEjec);
                        montoDisponible = parseFloat(pptoAsignado) - parseFloat(montoComp + montoEjec);
                        montoDisponible = parseFloat(montoDisponible).toFixed(2);
                        if (montoDisponible < 0) {
                            montoDisponible = 0;
                        }

                        // Actualizacion de Campos en el record NF - Partidas presupuestales
                        record.submitFields({
                            type: 'customrecord_nf_ppto',
                            id: idPartidaAsignado,
                            values: {
                                custrecord_nf_pptocomprometido: montoComp,
                                custrecord_nf_pptoejecutado: montoEjec,
                                custrecord_nf_pptodisponible: parseFloat(montoDisponible),
                                custrecord_nf_fecharep: cadenaFecha
                            }
                        });
                        var remainingUsage = scriptObj.getRemainingUsage();
                        //log.error(remainingUsage + ", actualización " + idPartidaAsignado, cadenaFecha + ' - ' + parseFloat(montoDisponible));

                    }

                    if (resultPpto.length == 400) {
                        firstLine = firstLine + i;
                        lastLine = firstLine + 400;
                        var mrTask = task.create({
                          taskType: task.TaskType.SCHEDULED_SCRIPT
                        });
                        mrTask.scriptId = 'customscript_nf_schedule_rpt_controlppto';
                        mrTask.deploymentId = 'customdeploy_nf_schedule_rpt_controlppto';
                        mrTask.params = {
                          'custscript_nf_rpt_ppto_vigente_schdl': pptoVigNumber,
                          'custscript_nf_rpt_presupuesto_schdl': presupuesto,
                          'custscript_nf_rpt_subsidiaria_schdl': subsidiaria,
                          'custscript_nf_rpt_periodo_schdl': periodo,
                          'custscript_nf_rpt_departamento_schdl': departamento,
                          'custscript_nf_rpt_clase_schdl': clase,
                          'custscriptcustscript_nf_rpt_ubic_schdl': location,
                          'custscript_nf_rpt_cuenta_contable_schdl': cuenta,
                          'custscript_nf_rpt_first_line_schdl': firstLine,
                          'custscriptnf_rpt_last_line_schdl': lastLine
                        };
                        mrTask.submit();
                      } else {
                        // Busqueda Record "NF - Rpt Control Presupuestal Log"
                        var filtros = new Array();
                        filtros[0] = search.createFilter({
                          name: 'isinactive',
                          operator: 'is',
                          values: ['F']
                        });
                        filtros[1] = search.createFilter({
                          name: 'custrecord_nf_rpt_controlppt_log_estado',
                          operator: 'is',
                          values: ['Procesando']
                        });
                        var searchLog = search.create({
                          type: 'customrecord_nf_rpt_controlppto_log',
                          columns: ['internalid'],
                          filters: filtros
                        });
            
                        var resultaLog = searchLog.run().getRange({
                          start: 0,
                          end: 10
                        });
            
                        if (resultaLog.length != null && resultaLog.length > 0) {
                          var idLog = resultaLog[0].getValue('internalid');
            
                          record.submitFields({
                            type: 'customrecord_nf_rpt_controlppto_log',
                            id: idLog,
                            values: {
                                custrecord_nf_rpt_controlppt_log_estado: 'Finalizado',
                            }
                          });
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
