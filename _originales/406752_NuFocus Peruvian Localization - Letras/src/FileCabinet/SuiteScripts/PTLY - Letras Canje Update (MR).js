/**
 *@NApiVersion 2.1
 *@NScriptType MapReduceScript
 *@NModuleScope Public
 */
 define([`N/record`, `N/search`, `N/runtime`],

 function (record, search, runtime) {
 
    const proceso = `PTLY - Letras Canje Update (MR)`;

     function getInputData() {
         
         let dataProcesar = [];
 
         log.audit(proceso, `GetInputData - INICIO`);
 
         try
         {
             let data = getLetrasPendientes(null, false);
 
             if (data.length > 0)
             {
                 dataProcesar = data;
             }
             else
             {
                data = getLetrasPendientes(null, true);
 
                if (data.length > 0)
                {
                    dataProcesar = data;
                }
                else
                {
                    log.error(proceso, `No se encontró información de transacciones a procesar`);
                }
             }
 
             log.audit(proceso,`Cantidad de registros a procesar: ${dataProcesar.length} - Data a procesar: ${JSON.stringify(dataProcesar)}`);
 
             log.debug(proceso, `GetInputData - FIN`);

             return dataProcesar;
         }
         catch(err)
         {
             log.error(proceso, `Excepción: ${JSON.stringify(err)}`);
             return null;
         }
     }
   
     function map(context) {
 
         const proceso = "PTLY - Letras Canje Update - Map";
 
         log.debug(proceso, `Map - INICIO`);
 
         try
         {
             let result = JSON.parse(context.value);
             log.debug(proceso, `Map - Datos a procesar: ${JSON.stringify(result)}`);
 
             if (!isEmpty(result))
             {
                let key = result.id;
                context.write(key, JSON.stringify(result));
             }
         }
         catch (e)
         {
             log.error(proceso, `Excepción: ${JSON.stringify(e.message)}`);
         }
         log.debug(proceso, `Map - FIN`);
     }
 
     function reduce(context) {
 
         const proceso = "PTLY - Letras Canje Update - Reduce";
         const script = runtime.getCurrentScript();

         log.debug(proceso, `Reduce - INICIO`);
         log.debug(proceso, `74. Remaining usage: ${script.getRemainingUsage()} - time ${new Date()}`);
 
         let respuesta = { error: false, message:``, key: context.key, data: {} };
         let mensaje = "";

         try
         {
             log.debug(proceso, `81. Reduce - Key : ${context.key} - Context - Values : ${JSON.stringify(context.values)}`);
 
             if (!isEmpty(context.values) && context.values.length > 0)
             {
                 for (let k = 0; k < context.values.length; k++)
                 {
                     let data = JSON.parse(context.values[k]);

                     try
                     {
                        let resultTrans = updTransaccion(data);
                        log.debug(proceso, `92.  resultTrans: ${JSON.stringify(resultTrans)}`);

                        if (!resultTrans.error)
                        {
                            let resultUpdDet = updLogDet(data, false, ``);
                            log.debug(proceso, `97.  resultUpdDet: ${JSON.stringify(resultUpdDet)}`);

                            if (!resultUpdDet.error)
                            {
                                let refinanciado = false;

                                if (data.refinanciado == 'T' || data.refinanciado == true)
                                    refinanciado = true;

                                let obj = {};
                                obj.id = data.id;
                                obj.idLog = data.idLog;
                                obj.idLogDet = data.idLogDet;
                                context.write(context.key, JSON.stringify(obj));

                                let dataLetraPend = getLetrasPendientes(data.idLog, refinanciado);
                                log.debug(proceso, `108.  dataLetraPend: ${JSON.stringify(dataLetraPend)} - dataLetraPend.length: ${dataLetraPend.length}`);
 
                                if (dataLetraPend.length == 0)
                                {
                                    let resultupdLog = updLog(data, false, ``);
                                    log.debug(proceso, `113.  resultupdLog: ${JSON.stringify(resultupdLog)}`);
                                }
                            }
                            else
                            {
                                log.error(proceso, `118. Error al actualizar registro Letra Proceso Detalle Log ID: ${data.idLogDet} - Detalles: ${resultUpdDet.mensaje}`);
                            }
                        }
                        else
                        {
                            let mensaje = `Error al actualizar transaccion ID: ${data.id} - Detalles: ${resultTrans.mensaje}`;
                            let resultupdLogDet = updLogDet(data, true, mensaje);
                            log.error(proceso, `125. Error al actualizar transaccion - ID: ${data.id} - resultupdLogDet: ${JSON.stringify(resultupdLogDet)}`);
                            if (!resultupdLogDet.error)
                            {
                                let resultupdLog = updLog(data, true, `Error al procesar las transacciones, por favor verifique el error por cada registro de "Letra - Proceso Log Detalle".`);
                                log.debug(proceso, `129.  resultupdLog: ${JSON.stringify(resultupdLog)}`);

                                let id = record.submitFields({
                                    type: `customsale_ns_deudor_letra`,
                                    id: data.id,
                                    values: {
                                        custbody_ptly_det_log_procesamiento: mensaje
                                    },
                                    options: {
                                        enableSourcing: false,
                                        ignoreMandatoryFields : true
                                    }
                                });

                                log.debug(proceso, `143.  id: ${id}`);
                            }
                        }
                     }
                     catch(e)
                     {
                         log.error(proceso, `Excepción: ${JSON.stringify(e.message)}`);
                     }
                 }
             }
         }
         catch (e)
         {
             respuesta.error = true;
             mensaje = `Excepcion Inesperada - Mensaje: ${JSON.stringify(e.message)}`;
             respuesta.detalle_error = mensaje;
             log.error(`Reduce error - `, mensaje);
         }
         log.debug(proceso, `Reduce - FIN`);
     }
 
     function summarize(summary) {
 
         const proceso = `PTLY - Letras Canje Update - Summarize`;
         dataProcesar = [];
         idLogs = [];
 
         try {
 
             log.debug(proceso, `Inicio - Summarize - summary: ${JSON.stringify(summary)}`);
 
             summary.output.iterator().each(function (key, value)
             {
                 let objResp = JSON.parse(value);
                 if (!isEmpty(objResp))
                 {
                     dataProcesar.push(objResp);
                 }  
                 return true;
             });
 
             if (dataProcesar.length > 0)
             {
                 for (let i=0; i < dataProcesar.length; i++)
                 {
                     log.debug(proceso,`Letra - Proceso Log: ${dataProcesar[i].idLog} -  Letra - Proceso Log Detalle: ${dataProcesar[i].idLogDet} procesado correctamente.`);
                 }
             }
 
             log.audit(proceso,`Total registros procesados: ${dataProcesar.length}`);
 
             log.debug(proceso, `Fin - Summarize`);
 
         }
         catch (e)
         {
             log.error(`Summarize catch error`, JSON.stringify(e.message));
         }
     }

    let getLetrasPendientes = (idLog, refinanciado) => 
    {
       let data = [];

       try
       {
           let params = getParams();

           if (!isEmpty(params) && !params.error)
           {
               let saveSearch = search.load({
                   id: `customsearch_ptly_letra_proc_log_det`
               });

               let filtroProceso = search.createFilter({
                   name: `custrecord_ptly_letra_proc_log_tipo`,
                   join: `custrecord_ptly_letra_proc_log_d_id`,
                   operator: search.Operator.IS,
                   values: params.idProceso
               });
               saveSearch.filters.push(filtroProceso);

               if (!refinanciado)
               {
                    let filtroTransGen = search.createFilter({
                        name: `custrecord_ptly_letra_proc_log_trans_gen`,
                        join: `custrecord_ptly_letra_proc_log_d_id`,
                        operator: search.Operator.NONEOF,
                        values: `@NONE@`
                    });
                    saveSearch.filters.push(filtroTransGen);

                    let filtroRefinaciacion = search.createFilter({
                        name: `custrecord_ptly_letra_proc_log_refinanc`,
                        join: `custrecord_ptly_letra_proc_log_d_id`,
                        operator: search.Operator.IS,
                        values: false
                     });
                     saveSearch.filters.push(filtroRefinaciacion);
               }
               else
               {
                let filtroTransGen = search.createFilter({
                    name: `custrecord_ptly_letra_proc_log_trans_gen`,
                    join: `custrecord_ptly_letra_proc_log_d_id`,
                    operator: search.Operator.ANYOF,
                    values: `@NONE@`
                });
                saveSearch.filters.push(filtroTransGen);

                let filtroRefinaciacion = search.createFilter({
                    name: `custrecord_ptly_letra_proc_log_refinanc`,
                    join: `custrecord_ptly_letra_proc_log_d_id`,
                    operator: search.Operator.IS,
                    values: true
                 });
                 saveSearch.filters.push(filtroRefinaciacion);
               }

               let filtroProcesado = search.createFilter({
                   name: `custrecord_ptly_letra_proc_log_d_ok`,
                   operator: search.Operator.IS,
                   values: false
               });
               saveSearch.filters.push(filtroProcesado);

               if (!isEmpty(idLog))
               {
                    let filtroId = search.createFilter({
                        name: `internalid`,
                        join: `custrecord_ptly_letra_proc_log_d_id`,
                        operator: search.Operator.IS,
                        values: idLog
                    });
                    saveSearch.filters.push(filtroId);
               }

               let resultSearch = saveSearch.run();
               let resultIndex = 0;
               let resultStep = 1000; // Number of records returned in one step (maximum is 1000)
               let resultado; // temporary variable used to store the result set
               let rangoInicial = 0;
               let completeResultSet = [];

               do {
                   resultado = resultSearch.getRange({
                       start: resultIndex,
                       end: resultIndex + resultStep
                   });
       
                   if (!isEmpty(resultado) && resultado.length > 0)
                   {
                       if (rangoInicial==0) completeResultSet = resultado;
                       else completeResultSet = completeResultSet.concat(resultado);
                   }
                   resultIndex = resultIndex + resultStep;
               } while (!isEmpty(resultado) && resultado.length > 0)
               rangoInicial = rangoInicial + resultStep;
       
               for (let i=0; !isEmpty(completeResultSet) && i < completeResultSet.length; i++)
               {
                   let objeto = {};
                   objeto.id = completeResultSet[i].getValue({name: resultSearch.columns[0]});
                   objeto.idLog = completeResultSet[i].getValue({name: resultSearch.columns[2]});
                   objeto.idLogDet = completeResultSet[i].getValue({name: resultSearch.columns[1]});
                   objeto.refinanciado = completeResultSet[i].getValue({name: resultSearch.columns[7]});
                   data.push(objeto);
               }
           }
           else
           {
               respuesta.error = true;
               responseObj.mensaje = `Error al cargar los parametros del script en funcion "getLetrasPendientes" - Detalle: ${JSON.stringify(params)}`;
           }
           
           return data;
       }
       catch(e)
       {
           log.error(proceso, `Excepcion en function getLetrasPendientes - Detalles: ${JSON.stringify(e)}`);
           return data;
       }
    }

    let updTransaccion = (data) => {

        let responseObj = { error: false, mensaje: ``, idRec: null };
        let id = null;

        try
        {
            let params = getParams();

            log.debug(proceso,`287. params: ${JSON.stringify(params)}`);

            if (!isEmpty(params) && !params.error)
            {
                const recordLetra = record.load({
                    type: `customsale_ns_deudor_letra`,
                    id: data.id,
                    isDynamic: true
                });
    
                if (!isEmpty(recordLetra))
                {
                    const idMoneda = recordLetra.getValue({
                        fieldId: `currency`,
                    });

                    const idEntity = recordLetra.getValue({
                        fieldId: `entity`
                    });
                    log.debug(proceso,`306. idMoneda: ${idMoneda} - idEntity: ${idEntity}`);

                    let entityRelaciona = getEntity(idEntity);

                    log.debug(proceso,`310. entityRelaciona: ${entityRelaciona}`);

                    if (!isEmpty(idMoneda))
                    {
                        let dataEstado = getItemConfigEstado(idMoneda, params.idEstadoTrans);
                        let account = null;
                        log.debug(proceso,`316. dataEstado: ${JSON.stringify(dataEstado)}`);

                        if (dataEstado.length > 0)
                        {
                            if (entityRelaciona == 'T' || entityRelaciona == true)
                                account = dataEstado[0].ccr
                            else
                                account = dataEstado[0].cc

                            recordLetra.setValue({
                                fieldId: `transtatus`,
                                value: dataEstado[0].idEstado
                            });

                            recordLetra.setValue({
                                fieldId: `custbody_ptly_det_log_procesamiento`,
                                value: ``
                            });

                            recordLetra.setValue({
                                fieldId: `account`,
                                value: account
                            });

                            id = recordLetra.save();
                            responseObj.idRec = id;
                        }
                        else
                        {
                            responseObj.error = true;
                            responseObj.mensaje = `Error al cargar configuración de estados de transacción para setear cuenta contable y estado. Moneda ID: ${idMoneda} - Estado ID: ${params.idEstadoTrans} - ID Transaccion ${data.id}`;
                        }
                    }
                }
            }
            else
            {
                responseObj.error = true;
                responseObj.mensaje = `Error al cargar los parametros del script en function "updTransaccion" - ID Transaccion ${data.id}`;                
            }
        }
        catch(e)
        {
            responseObj.error = true;
            responseObj.mensaje = `Excepcion inesperada al actualizar Transaccion ID: ${data.id} - Detalles: ${JSON.stringify(e.message)}`;
        }

        return responseObj;			
    }

    let updLogDet = (data, error, mensaje) => {

        let responseObj = { error: false, mensaje: ``, idRec: null };
        let id = null;

        try
        {
            const recordDetLog = record.load({
                type: `customrecord_ptly_letra_proc_log_d`,
                id: data.idLogDet,
                isDynamic: true
            });

            if (!isEmpty(recordDetLog))
            {
                if (error)
                {
                    recordDetLog.setValue({
                        fieldId: `custrecord_ptly_letra_proc_log_d_ok`,
                        value: false
                    });
                    
                    recordDetLog.setValue({
                        fieldId: `custrecord_ptly_letra_proc_log_d_detalle`,
                        value: mensaje
                    });
                }
                else
                {
                    recordDetLog.setValue({
                        fieldId: `custrecord_ptly_letra_proc_log_d_ok`,
                        value: true
                    });

                    recordDetLog.setValue({
                        fieldId: `custrecord_ptly_letra_proc_log_d_detalle`,
                        value: mensaje
                    });
                }

                id = recordDetLog.save();
            }

            responseObj.idRec = id;
        }
        catch(e)
        {
            responseObj.error = true;
            responseObj.mensaje = `Excepcion inesperada al actualizar "Letra - Proceso Log Detalle" ID: ${data.idLogDet} - Detalles: ${JSON.stringify(e)}`;
        }

        return responseObj;			
    }

    let updLog = (data, error, mensaje) => {

        let responseObj = { error: false, mensaje: ``, idRec: null };
        let id = null;

        try
        {
            let actualizar = true;
            let params = getParams();

            log.debug(proceso,`417. params: ${JSON.stringify(params)}`);

            if (!isEmpty(params) && !params.error)
            {
                const recordLog = record.load({
                    type: `customrecord_ptly_letra_proc_log`,
                    id: data.idLog,
                    isDynamic: true
                });

                if (!isEmpty(recordLog))
                {
                    if (error)
                    {
                        let estadoActual = recordLog.getValue({
                            fieldId: `custrecord_ptly_letra_proc_log_estado`
                        });

                        if (estadoActual == params.idEstadoErr)
                        {
                            actualizar = false;
                        }
                        else
                        {
                            recordLog.setValue({
                                fieldId: `custrecord_ptly_letra_proc_log_estado`,
                                value: params.idEstadoErr
                            });
    
                            recordLog.setValue({
                                fieldId: `custrecord_ptly_letra_proc_log_detalle`,
                                value: mensaje
                            });
                        }
                    }
                    else
                    {
                        recordLog.setValue({
                            fieldId: `custrecord_ptly_letra_proc_log_estado`,
                            value: params.idEstadoOK
                        });

                        recordLog.setValue({
                            fieldId: `custrecord_ptly_letra_proc_log_detalle`,
                            value: ``
                        });
                    }

                    if (actualizar)
                    {
                        id = recordLog.save();
                    }
                }
                responseObj.idRec = id;   
            }
            else
            {
                responseObj.error = true;
                responseObj.mensaje = `Error al cargar los parametros del script para actualizar registro "Letra - Proceso Log" - ID Letra ${data.idLetra}`;                
            }
        }
        catch(e)
        {
            responseObj.error = true;
            responseObj.mensaje = `Excepcion inesperada al actualizar Letra ID: ${data.idLetra} - Detalles: ${JSON.stringify(e.message)}`;
        }

        return responseObj;			
    }

    let getItemConfigEstado = (idMoneda, idEstado) => {
 
        let data = [];
        let ssTransactions = search.load({
            id: `customsearch_ptly_letra_estado_trans`
        });

        let filtroMoneda = search.createFilter({
            name: `custrecord_ptly_letra_est_trans_moneda`,
            operator: search.Operator.IS,
            values: idMoneda
        });
        ssTransactions.filters.push(filtroMoneda);

        let filtroEstado = search.createFilter({
            name: `custrecord_ptly_letra_est_trans_id`,
            operator: search.Operator.IS,
            values: idEstado
        });
        ssTransactions.filters.push(filtroEstado);

        let resultSearch = ssTransactions.run();
        let completeResultSet = [];
        let resultIndex = 0;
        let resultStep = 1000; // Number of records returned in one step (maximum is 1000)
        let resultado; // temporary variable used to store the result set

        do {
            // fetch one result set
            resultado = resultSearch.getRange({
                start: resultIndex,
                end: resultIndex + resultStep
            });
            if (!isEmpty(resultado) && resultado.length > 0) {
                if (resultIndex == 0) completeResultSet = resultado;
                else completeResultSet = completeResultSet.concat(resultado);
            }
            // increase pointer
            resultIndex = resultIndex + resultStep;
            // once no records are returned we already got all of them
        } while (!isEmpty(resultado) && resultado.length > 0 && resultado.length == 1000)

        for (let j = 0; j < completeResultSet.length; j++)
        {
            let objeto = {};
            objeto.idMoneda = completeResultSet[j].getValue(resultSearch.columns[0]);
            objeto.idEstado = completeResultSet[j].getValue(resultSearch.columns[2]);
            objeto.cc = completeResultSet[j].getValue(resultSearch.columns[3]);
            objeto.ccr = completeResultSet[j].getValue(resultSearch.columns[4]);
            data.push(objeto);
        }

        return data;
    }
    
    let getEntity = (idEntity) => {

        let data = false;
        let entityObj = search.lookupFields({
            type: search.Type.ENTITY,
            id: idEntity,
            columns: ['custentity_ptly_empresa_relacionada']
        });
        log.debug(proceso, `551. entityObj: ${JSON.stringify(entityObj)}`);
        if (!isEmpty(entityObj))
        {
            let aux = entityObj.custentity_ptly_empresa_relacionada;

            if (!isEmpty(aux))
            {
                data = aux;
            }
        }
        return data;
    }

    let isEmpty = (value) => {

        if (value === ``)
        {
            return true;
        }

        if (value === null)
        {
            return true;
        }

        if (value === undefined)
        {
            return true;
        }
        
        if (value === `undefined`)
        {
            return true;
        }

        if (value === `null`)
        {
            return true;
        }

        return false;
    }

    let getParams = () => {
        
        let response = { error: false, mensaje:``, contextocrear:``, contextomodificar:`` };
        
        try {
            let currScript = runtime.getCurrentScript();
            response.idProceso = currScript.getParameter(`custscript_ptly_letra_canje_upd_mr_1`);
            response.idEstadoTrans = currScript.getParameter(`custscript_ptly_letra_canje_upd_mr_2`);
            response.idEstadoErr = currScript.getParameter(`custscript_ptly_letra_canje_upd_mr_3`);
            response.idEstadoOK = currScript.getParameter(`custscript_ptly_letra_canje_upd_mr_4`);
        } catch (e) {
            response.error = true;
            response.mensaje = `Netsuite Error - Excepción:  ${e.message}`;
        }

        return response;
    }

     return {
         getInputData: getInputData,
         map: map,
         reduce: reduce,
         summarize: summarize
     }
 });