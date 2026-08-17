/**
 *@NApiVersion 2.1
 *@NScriptType MapReduceScript
 *@NModuleScope Public
 */
 define([`N/record`, `N/search`, `N/runtime`, `N/format`],

 function (record, search, runtime, format) {
 
    const proceso = `PTLY - Protesto Letra Update (MR)`;

     function getInputData() {

        const proceso = "PTLY - Protesto Letra Update - getInputData";
         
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
 
         const proceso = "PTLY - Protesto Letra Update - Map";
 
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
 
         const proceso = "PTLY - Protesto Letra Update - Reduce";
         const script = runtime.getCurrentScript();

         log.debug(proceso, `Reduce - INICIO`);
         log.debug(proceso, `76. Remaining usage: ${script.getRemainingUsage()} - time ${new Date()}`);
 
         let respuesta = { error: false, message:``, key: context.key, data: {} };
         let mensaje = "";

         try
         {
             log.debug(proceso, `83. Reduce - Key : ${context.key} - Context - Values : ${JSON.stringify(context.values)}`);
 
             if (!isEmpty(context.values) && context.values.length > 0)
             {
                 for (let k = 0; k < context.values.length; k++)
                 {
                     let data = JSON.parse(context.values[k]);

                     try
                     {               
                        let resultCopy = copyTrans(data);
                        log.debug(proceso, `94. resultCopy: `+JSON.stringify(resultCopy));

                        if (!resultCopy.error)
                        {
                            let resultUpdDet = updLogDet(data, false, ``, resultCopy.idRec);
                            log.debug(proceso, `99.  resultUpdDet: ${JSON.stringify(resultUpdDet)}`);

                            if (!resultUpdDet.error)
                            {
                                let obj = {};
                                obj.id = data.id;
                                obj.idLog = data.idLog;
                                obj.idLogDet = data.idLogDet;
                                context.write(context.key, JSON.stringify(obj));

                                let dataLetraPend = getLetrasPendientes(data.idLog);
                                log.debug(proceso, `110.  dataLetraPend: ${JSON.stringify(dataLetraPend)} - dataLetraPend.length: ${dataLetraPend.length}`);
    
                                if (dataLetraPend.length == 0)
                                {
                                    let resultupdLog = updLog(data, false, ``);
                                    log.debug(proceso, `115.  resultupdLog: ${JSON.stringify(resultupdLog)}`);
                                }
                            }
                            else
                            {
                                log.error(proceso, `120. Error al actualizar registro Letra Proceso Detalle Log ID: ${data.idLogDet} - Detalles: ${resultUpdDet.mensaje}`);
                            }
                        }
                        else
                        {
                            let mensaje = `Error al realizar copia de transaccion de Letra Deudora, Letra ID: ${data.id} - Detalles: ${resultCopy.mensaje}`;
                            let resultupdLogDet = updLogDet(data, true, mensaje);
                            log.debug(proceso, `127.  resultupdLogDet: ${JSON.stringify(resultupdLogDet)}`);
                            log.error(proceso, `Error al realizar copia de transaccion de Letra Deudora, Letra ID: ${data.id} - Detalles: ${resultCopy.mensaje}`);
                            if (!resultupdLogDet.error)
                            {
                                let resultupdLog = updLog(data, true, `Error al procesar las transacciones, por favor verifique el error por cada registro de "Letra - Proceso Log Detalle".`);
                                log.debug(proceso, `132.  resultupdLog: ${JSON.stringify(resultupdLog)}`);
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
 
         const proceso = `PTLY - Protesto Letra Update - Summarize`;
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
                     log.debug(proceso,`Letra - Proceso Log: ${dataProcesar[i].idLog} procesado correctamente.`);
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

                let filtroTransGen = search.createFilter({
                    name: `custrecord_ptly_letra_proc_log_trans_gen`,
                    join: `custrecord_ptly_letra_proc_log_d_id`,
                    operator: search.Operator.NONEOF,
                    values: `@NONE@`
                });
                saveSearch.filters.push(filtroTransGen);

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
                     log.debug(proceso, `238. idLog: ${idLog}`);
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
                    objeto.fecha = completeResultSet[i].getValue({name: resultSearch.columns[4]});
                    objeto.fechaVencimiento = completeResultSet[i].getValue({name: resultSearch.columns[5]});
                    objeto.tranid = completeResultSet[i].getValue({name: resultSearch.columns[8]});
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

    let getDataTrans = (params) => 
    {
       let data = [];

       try
       {            
        let saveSearch = search.load({
            id: `customsearch_ptly_letras_env_bco`
        });

        //let idsLetrasDet = params.idsLetrasDet.split(",");

        if (!isEmpty(params.id))
        {
            /*if (idsLetrasDet.length > 0)
            {*/
                let filtroId = search.createFilter({
                    name: `internalid`,
                    operator: search.Operator.IS,
                    values: params.id//idsLetrasDet[0]
                });
                saveSearch.filters.push(filtroId);
            //}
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
            objeto.idCliente = completeResultSet[i].getValue({name: resultSearch.columns[6]});
            objeto.idMoneda = completeResultSet[i].getValue({name: resultSearch.columns[7]});
            //objeto.idDireccion = completeResultSet[i].getValue({name: resultSearch.columns[6]});
            objeto.idUbicacion = completeResultSet[i].getValue({name: resultSearch.columns[8]});
            objeto.idDepartamento = completeResultSet[i].getValue({name: resultSearch.columns[9]});
            objeto.idClase = completeResultSet[i].getValue({name: resultSearch.columns[10]});
            objeto.idSubsidiaria = completeResultSet[i].getValue({name: resultSearch.columns[11]});
            objeto.empRelacionada = completeResultSet[i].getValue({name: resultSearch.columns[12]});
            data.push(objeto);
        }
        return data;
       }
       catch(e)
       {
           log.error(proceso, `Excepcion en function getDataTrans - Detalles: ${JSON.stringify(e)}`);
           return data;
       }
    }

    let updLog = (data, error, mensaje) => {

        let responseObj = { error: false, mensaje: ``, idRec: null };
        let id = null;

        try
        {
            let actualizar = true;
            let params = getParams();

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
                responseObj.mensaje = `Error al cargar los parametros del script para actualizar registro Letra ID ${data.id}`;                
            }
        }
        catch(e)
        {
            responseObj.error = true;
            responseObj.mensaje = `Excepcion inesperada al actualizar Letra ID ${data.id} - Detalles: ${JSON.stringify(e.message)}`;
        }

        return responseObj;			
    }

    let copyTrans = (dataLog) => {

        let responseObj = { error: false, mensaje: ``, idRec: null };

        try
        {
            let esOneWorld = false;
            let config = getConfig();
            let subsidiaria = null;
            log.debug(proceso, `446. config: ${JSON.stringify(config)} - esOneWorld: ${esOneWorld}`);
            log.debug(proceso, `447. dataLog: ${JSON.stringify(dataLog)}`);
            let params = getParams();

            log.debug(proceso,`450. params: ${JSON.stringify(params)}`);

            if (!isEmpty(params) && !params.error)
            {   
                const recordTransac = record.copy({
                    type: `customsale_ns_deudor_letra`,
                    id: dataLog.id,
                    isDynamic: true,
                });
                log.debug(proceso,`459. recordTransac: ${JSON.stringify(recordTransac)}`);
                if (!isEmpty(recordTransac))
                {
                    const idMoneda = recordTransac.getValue({
                        fieldId: `currency`,
                    });

                    const idEntity = recordTransac.getValue({
                        fieldId: `entity`
                    });

                    if (esOneWorld)
                    {
                       subsidiaria = recordTransac.getValue({
                           fieldId: `subsidiary`,
                       });
                    }

                    log.debug(proceso,`455. idMoneda: ${idMoneda} - idEntity: ${idEntity}`);

                    let entityRelaciona = getEntity(idEntity);

                    log.debug(proceso,`459. entityRelaciona: ${entityRelaciona}`);

                    if (!isEmpty(idMoneda))
                    {
                        let dataEstado = getItemConfigEstado(idMoneda, params.idEstado);
                        let account = null;
                        log.debug(proceso,`487. dataEstado: ${JSON.stringify(dataEstado)}`);

                        if (dataEstado.length > 0)
                        {
                            if (entityRelaciona == 'T' || entityRelaciona == true)
                                account = dataEstado[0].ccr
                            else
                                account = dataEstado[0].cc


                            let currentStatus = recordTransac.getValue({
                                fieldId: `transtatus`
                            });

                            log.debug(proceso,`501. currentStatus: ${currentStatus}`);

                            if (currentStatus == `H`)//EN DESCUENTO
                            {
                                recordTransac.setValue({
                                    fieldId: `custbody_ptly_letra_from_ld`,
                                    value: true
                                });
                            }

                            recordTransac.setValue({
                                fieldId: `transtatus`,
                                value: dataEstado[0].idEstado
                            });

                            recordTransac.setValue({
                                fieldId: `account`,
                                value: account
                            });

                            if (!isEmpty(dataLog.fecha))
                            {
                                recordTransac.setValue({
                                    fieldId: `trandate`,
                                    value: format.parse({value:dataLog.fecha, type: format.Type.DATE})
                                });
                            }

                            if (!isEmpty(dataLog.fechaVencimiento))
                            {
                                recordTransac.setValue({
                                    fieldId: `duedate`,
                                    value: format.parse({value:dataLog.fechaVencimiento, type: format.Type.DATE})
                                });
                            }

                            recordTransac.setValue({
                                fieldId: `custbody_ptly_letra_gen_ref`,
                                value: false
                            });

                            let dataConfig = getConfigLetra(subsidiaria);

                            if (dataConfig.length > 0)
                            {
                                id = recordTransac.save();

                                log.debug(proceso,`548. id: ${id}`);
    
                                if (!isEmpty(id) && !isEmpty(dataLog.tranid))
                                {
                                    if (!isEmpty(dataConfig[0].prefijoTrans))
                                    {
                                        let idAux = record.submitFields({
                                            type: `customsale_ns_deudor_letra`,
                                            id: id,
                                            values: {
                                                tranid: `${dataConfig[0].prefijoTrans} ${dataLog.tranid}`
                                            },
                                            options: {
                                                enableSourcing: false,
                                                ignoreMandatoryFields : true
                                            }
                                        });
                                        log.debug(proceso,`565. idAux: ${idAux}`);
                                        responseObj.idRec = id;
                                    }
                                    else
                                    {
                                        responseObj.error = true;
                                        responseObj.mensaje = `No se pudo generar transacción porque no esta configurado el prefijo de la transaccion de Aceptación Banco - ID Transaccion ${dataLog.id}`;
                                    }
                                }
                                else
                                {
                                    responseObj.error = true;
                                    responseObj.mensaje = `No se pudo generar el numero de letra porque no se pudo obtener el numero de la letra origen campo "Numero Letra Origen" nulo - ID Transaccion ${dataLog.id}`;
                                }
    
                            }
                        }
                        else
                        {
                            responseObj.error = true;
                            responseObj.mensaje = `Error al cargar configuración de estados de transacción para setear cuenta contable y estado. Moneda ID: ${idMoneda} - Estado ID: ${params.idEstado} - ID Transaccion ${dataLog.id}`;
                        }
                    }
                }
                else
                {
                    responseObj.error = true;
                    responseObj.mensaje = `Error al realizar copy de la transacción - Letra ID: ${dataLog.id}`;
                }
            }
                        else
            {
                respuesta.error = true;
                responseObj.mensaje = `Error al cargar los parametros del script en funcion "getLetrasPendientes" - Detalle: ${JSON.stringify(params)}`;
            }
        }
        catch(e)
        {
            responseObj.error = true;
            responseObj.mensaje = `Excepcion inesperada al crear transacción de Canje de Letra, Letra - Proceso Log ID: ${dataLog.id} - Detalles: ${JSON.stringify(e.message)}`;
        }
        return responseObj;			
    }

    let getEntity = (idEntity) => {

        let data = false;
        let entityObj = search.lookupFields({
            type: search.Type.ENTITY,
            id: idEntity,
            columns: ['custentity_ptly_empresa_relacionada']
        });
        log.debug(proceso, `617. entityObj: ${JSON.stringify(entityObj)}`);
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

    let updLogDet = (data, error, mensaje, idLetraGen) => {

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
                        fieldId: `custrecord_ptly_letra_proc_log_d_letra_g`,
                        value: idLetraGen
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

    let getConfig = () => {
 
        const proceso = `getConfig`;
        let data = [];
        let ssTransactions = search.load({
            id: `customsearch_ptly_nufocus_hab_func`
        });

        let filtroOW = search.createFilter({
            name: `custrecordnufocus_letras_hab_oneworld`,
            operator: search.Operator.IS,
            values: true
        });
        ssTransactions.filters.push(filtroOW);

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
            objeto.idItem = completeResultSet[j].getValue(resultSearch.columns[0]);
            objeto.habLetrasVentas = completeResultSet[j].getValue(resultSearch.columns[1]);
            objeto.habLetrasCpras = completeResultSet[j].getValue(resultSearch.columns[2]);
            objeto.esOneWorld = completeResultSet[j].getValue(resultSearch.columns[3]);
            data.push(objeto);
        }

        return data;
    }

    let getConfigLetra = (idSubsidiaria) => {
 
        let data = [];
        let ssTransactions = search.load({
            id: `customsearch_ptly_nufocus_hab_func`
        });

        if (!isEmpty(idSubsidiaria))
        {
            let filtroSubsidiaria = search.createFilter({
                name: `custrecordnufocus_subsidiaria`,
                operator: search.Operator.IS,
                values: idSubsidiaria
            });
            ssTransactions.filters.push(filtroSubsidiaria);
        }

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
            objeto.idItem = completeResultSet[j].getValue(resultSearch.columns[0]);
            objeto.habLetrasVentas = completeResultSet[j].getValue(resultSearch.columns[1]);
            objeto.habLetrasCpras = completeResultSet[j].getValue(resultSearch.columns[2]);
            objeto.serie = completeResultSet[j].getValue(resultSearch.columns[6]);
            objeto.prefijoTrans = completeResultSet[j].getValue(resultSearch.columns[10]);
            data.push(objeto);
        }

        return data;
    }

    let getParams = () => {
        
        let response = { error: false, mensaje:``, contextocrear:``, contextomodificar:`` };
        
        try {
            let currScript = runtime.getCurrentScript();
            response.idProceso = currScript.getParameter(`custscript_ptly_letra_protesto_upd_mr_1`);
            response.idEstadoOK = currScript.getParameter(`custscript_ptly_letra_protesto_upd_mr_2`);
            response.idEstadoErr = currScript.getParameter(`custscript_ptly_letra_protesto_upd_mr_3`);
            response.idEstado = currScript.getParameter(`custscript_ptly_letra_protesto_upd_mr_4`);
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