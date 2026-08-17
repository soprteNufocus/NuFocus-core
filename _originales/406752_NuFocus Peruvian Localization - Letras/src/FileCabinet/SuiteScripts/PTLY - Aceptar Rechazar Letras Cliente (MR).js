/**
 *@NApiVersion 2.1
 *@NScriptType MapReduceScript
 *@NModuleScope Public
 */
 define([`N/record`, `N/search`, `N/runtime`],

 function (record, search, runtime) {
 
    const proceso = `PTLY - Aceptar Rechazar Letras Cliente (MR)`;

     function getInputData() {
         
         let dataProcesar = [];
 
         log.audit(proceso, `GetInputData - INICIO`);
 
         try
         {
             let data = getLetrasPendientes();
 
             if (data.length > 0)
             {
                 dataProcesar = data;
             }
             else
             {
                 log.error(proceso, `No se encontró información de transacciones a procesar`);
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
 
         const proceso = "PTLY - Generacion Letra - Map";
 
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
 
         const proceso = "PTLY - Generacion Letra - Reduce";
         const script = runtime.getCurrentScript();

         log.debug(proceso, `Reduce - INICIO`);
         log.debug(proceso, `74. Remaining usage: ${script.getRemainingUsage()} - time ${new Date()}`);
 
         let respuesta = { error: false, message:``, key: context.key, data: {} };
         let mensaje = "";

         try
         {
             log.debug(proceso, `80. Reduce - Key : ${context.key} - Context - Values : ${JSON.stringify(context.values)}`);
 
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
                                let obj = {};
                                obj.id = data.id;
                                obj.idLog = data.idLog;
                                obj.idLogDet = data.idLogDet;
                                context.write(context.key, JSON.stringify(obj));

                                let dataLetraPend = getLetrasPendientes(data.idLog);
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
 
         const proceso = `PTLY - Generacion Letra - Summarize`;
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

    let getLetrasPendientes = (idLog) => 
    {
       let data = [];

       try
       {
           let params = getParams();
           let arrayIdProc = [];

           //log.debug(proceso,`197. params: ${JSON.stringify(params)}`);

           if (!isEmpty(params) && !params.error)
           {
               let saveSearch = search.load({
                   id: `customsearch_ptly_letra_proc_log_det`
               });

               arrayIdProc.push(params.idProcesoAcep);
               arrayIdProc.push(params.idProcesoRech);
               log.debug(proceso,`208. arrayIdProc: ${JSON.stringify(arrayIdProc)}`);

               let filtroProceso = search.createFilter({
                   name: `custrecord_ptly_letra_proc_log_tipo`,
                   join: `custrecord_ptly_letra_proc_log_d_id`,
                   operator: search.Operator.ANYOF,
                   values: arrayIdProc
               });
               saveSearch.filters.push(filtroProceso);

               if (!isEmpty(idLog))
               {
                    let filtroId = search.createFilter({
                        name: `internalid`,
                        join: `custrecord_ptly_letra_proc_log_d_id`,
                        operator: search.Operator.IS,
                        values: idLog
                    });
                    saveSearch.filters.push(filtroId);
                    log.debug(proceso, `227. idLog: ${idLog}`);
               }

                let filtroProcesado = search.createFilter({
                    name: `custrecord_ptly_letra_proc_log_d_ok`,
                    operator: search.Operator.IS,
                    values: false
                });
                saveSearch.filters.push(filtroProcesado);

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
                   objeto.idProceso = completeResultSet[i].getValue({name: resultSearch.columns[3]});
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
        let idEstadoTrans = null;

        try
        {
            let params = getParams();

            if (!isEmpty(params) && !params.error)
            {
                const recordLetra = record.load({
                    type: `customsale_ns_deudor_letra`,
                    id: data.id,
                    isDynamic: true
                });

                log.debug(proceso,`295. recordLetra: ${JSON.stringify(recordLetra)}`);
    
                if (!isEmpty(recordLetra))
                {
                    log.debug(proceso,`299. data.idProceso: ${data.idProceso} - params.idProcesoAcep: ${params.idProcesoAcep}`);
                    if (data.idProceso == params.idProcesoAcep)//ACEPTACION DE LETRA
                    {
                        idEstadoTrans = params.idEstadoTransAcep;
                    }
                    else
                    {
                        if (data.idProceso == params.idProcesoRech)//RECHAZO DE LETRA
                            idEstadoTrans = params.idEstadoTransRech;   
                    }
                    log.debug(proceso,`309. idEstadoTrans: ${idEstadoTrans}`);

                    if (!isEmpty(idEstadoTrans))
                    {
                        recordLetra.setValue({
                            fieldId: `transtatus`,
                            value: idEstadoTrans
                        });

                        recordLetra.setValue({
                            fieldId: `custbody_ptly_det_log_procesamiento`,
                            value: ``
                        });
    
                        id = recordLetra.save();
                        responseObj.idRec = id;
                    }
                    else
                    {
                        responseObj.error = true;
                        responseObj.mensaje = `Error al actualizar estado de transaccion. ID Transaccion ${data.id} - ID Proceso: ${data.idProceso}`;
                    }
                }
            }
            else
            {
                responseObj.error = true;
                responseObj.mensaje = `Error al cargar los parametros del script en function "updTransaccion" - ID Transaccion ${data.id} - ID Proceso: ${data.idProceso}`;                
            }
        }
        catch(e)
        {
            responseObj.error = true;
            responseObj.mensaje = `Excepcion inesperada al actualizar Transaccion ID: ${data.id} - ID Proceso: ${data.idProceso} - Detalles: ${JSON.stringify(e.message)}`;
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

        const proceso = `updLog`;
        let responseObj = { error: false, mensaje: ``, idRec: null };
        let id = null;

        try
        {
            let actualizar = true;
            let params = getParams();

            //log.debug(proceso,`383. params: ${JSON.stringify(params)}`);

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
                            fieldId: `	custrecord_ptly_letra_proc_log_estado`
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
            response.idEstadoErr = currScript.getParameter(`custscript_ptly_acep_rech_letra_cli_mr_e`);
            response.idEstadoOK = currScript.getParameter(`custscript_ptly_acep_rech_letra_cli_mr_o`);
            response.idProcesoAcep = currScript.getParameter(`custscript_ptly_acep_rech_letra_cli_mrpa`);
            response.idProcesoRech = currScript.getParameter(`custscript_ptly_acep_rech_letra_cli_mrpr`);
            response.idEstadoTransAcep = currScript.getParameter(`custscript_ptly_acep_rech_letra_cli_mrea`);
            response.idEstadoTransRech = currScript.getParameter(`custscript_ptly_acep_rech_letra_cli_mrer`);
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