/**
 *@NApiVersion 2.1
 *@NScriptType MapReduceScript
 *@NModuleScope Public
 */
 define([`N/record`, `N/search`, `N/runtime`, `N/format`],

 function (record, search, runtime, format) {
 
    const proceso = `PTLY - Letras Renovacion Update  (MR)`;

     function getInputData() {

        const proceso = "PTLY - Letras Renovacion Update  - getInputData";
         
         let dataProcesar = [];
 
         log.audit(proceso, `GetInputData - INICIO`);
 
         try
         {
             let data = getRenovacionDet();
 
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
 
         const proceso = "PTLY - Letras Renovacion Update  - Map";
 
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
 
         const proceso = "PTLY - Letras Renovacion Update  - Reduce";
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
                        let resultCreate = copyTrans(data);
                        log.debug(proceso, `94. resultCreate: `+JSON.stringify(resultCreate));

                        if (!resultCreate.error)
                        {
                            let resultUpdDet = updLogDet(data, false, ``, resultCreate.idRec);
                            log.debug(proceso, `99.  resultUpdDet: ${JSON.stringify(resultUpdDet)}`);

                            if (!resultUpdDet.error)
                            {
                                let obj = {};
                                obj.id = data.id;
                                context.write(context.key, JSON.stringify(obj));

                                let dataRenPend = getRenovacionDet(data.idRegRen);
                                log.debug(proceso, `108.  dataRenPend: ${JSON.stringify(dataRenPend)} - dataRenPend.length: ${dataRenPend.length}`);
    
                                if (dataRenPend.length == 0)
                                {
                                    let resultupdLog = updLog(data, false, ``);
                                    log.debug(proceso, `113.  resultupdLog: ${JSON.stringify(resultupdLog)}`);
                                }
                            }
                            else
                            {
                                log.error(proceso, `118. Error al actualizar registro Renovacion Detalle ID: ${data.id} - Detalles: ${resultUpdDet.mensaje}`);
                            }
                        }
                        else
                        {
                            let mensaje = `Error al realizar copia de transaccion de Letra Deudora, Renovacion Detalle ID: ${data.id} - Detalles: ${resultCreate.mensaje}`;
                            let resultupdLogDet = updLogDet(data, true, mensaje);
                            log.debug(proceso, `125.  resultupdLogDet: ${JSON.stringify(resultupdLogDet)}`);
                            log.error(proceso, `Error al realizar crear transaccion de Letra Deudora, Renovacion Detalle ID: ${data.id} - Detalles: ${resultCreate.mensaje}`);
                            if (!resultupdLogDet.error)
                            {
                                let resultupdLog = updLog(data, true, `Error al procesar las transacciones, por favor verifique el error por cada registro de "Detalle".`);
                                log.debug(proceso, `130.  resultupdLog: ${JSON.stringify(resultupdLog)}`);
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
             log.error(proceso,`Reduce error -  ${mensaje}`);
         }
         log.debug(proceso, `Reduce - FIN`);
     }
 
     function summarize(summary) {
 
         const proceso = `PTLY - Letras Renovacion Update  - Summarize`;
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
                     log.debug(proceso,`Letra - Renovación / Refinanciación Det ID: ${dataProcesar[i].id} procesado correctamente.`);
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

     let getRenovacionDet = (idReg) => 
     {
        let data = [];
 
        try
        {
            let params = getParams();

            if (!isEmpty(params) && !params.error)
            {
                let saveSearch = search.load({
                    id: `customsearch_ptly_letra_ren_ref_det`
                });
                let filtroProceso = search.createFilter({
                    name: `custrecord_ptly_letra_ren_ref_proc`,
                    join: `custrecord_ptly_letra_ren_ref_d_id`,
                    operator: search.Operator.IS,
                    values: params.idProceso
                });
                saveSearch.filters.push(filtroProceso);

                if (!isEmpty(idReg))
                {
                     let filtroId = search.createFilter({
                         name: `internalid`,
                         join: `custrecord_ptly_letra_ren_ref_d_id`,
                         operator: search.Operator.IS,
                         values: idReg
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
                    objeto.id = completeResultSet[i].getValue(resultSearch.columns[0]);
                    objeto.idLetraOrigen = completeResultSet[i].getValue(resultSearch.columns[7]);
                    objeto.importe = completeResultSet[i].getValue(resultSearch.columns[1]);
                    objeto.idLetras = completeResultSet[i].getValue({name: resultSearch.columns[2]});
                    objeto.idRegRen = completeResultSet[i].getValue({name: resultSearch.columns[3]});
                    objeto.fecha = completeResultSet[i].getValue({name: resultSearch.columns[4]});
                    objeto.tranid = completeResultSet[i].getValue({name: resultSearch.columns[9]});
                    objeto.fechaVencimiento = completeResultSet[i].getValue({name: resultSearch.columns[6]});
                    data.push(objeto);
                }
            }
            else
            {
                respuesta.error = true;
                responseObj.mensaje = `Error al cargar los parametros del script en funcion "getRenovacionDet" - Detalle: ${JSON.stringify(params)}`;
            }
            
            return data;
        }
        catch(e)
        {
            log.error(proceso, `Excepcion en function getRenovacionDet - Detalles: ${JSON.stringify(e)}`);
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
                const recordRen = record.load({
                    type: `customrecord_ptly_letra_ren_ref`,
                    id: data.idRegRen,
                    isDynamic: true
                });

                if (!isEmpty(recordRen))
                {
                    if (error)
                    {
                        let estadoActual = recordRen.getValue({
                            fieldId: `custrecord_ptly_letra_ren_ref_estado`
                        });

                        if (estadoActual == params.idEstadoErr)
                        {
                            actualizar = false;
                        }
                        else
                        {
                            recordRen.setValue({
                                fieldId: `custrecord_ptly_letra_ren_ref_estado`,
                                value: params.idEstadoErr
                            });
    
                            recordRen.setValue({
                                fieldId: `custrecord_ptly_letra_ren_ref_det`,
                                value: mensaje
                            });
                        }
                    }
                    else
                    {
                        recordRen.setValue({
                            fieldId: `custrecord_ptly_letra_ren_ref_estado`,
                            value: params.idEstadoOK
                        });

                        recordRen.setValue({
                            fieldId: `custrecord_ptly_letra_ren_ref_det`,
                            value: ``
                        });
                    }

                    if (actualizar)
                    {
                        id = recordRen.save();
                    }
                }
                responseObj.idRec = id;   
            }
            else
            {
                responseObj.error = true;
                responseObj.mensaje = `Error al cargar los parametros del script para actualizar registro Letra - Renovación / Refinanciación Det ID ${data.id}`;                
            }
        }
        catch(e)
        {
            responseObj.error = true;
            responseObj.mensaje = `Letra - Renovación / Refinanciación DET ID ${data.id} - Detalles: ${JSON.stringify(e.message)}`;
        }

        return responseObj;			
    }

    let copyTrans = (dataParams) => {

        let responseObj = { error: false, mensaje: ``, idRec: null };

        try
        {
            log.debug(proceso, `356. dataParams: ${JSON.stringify(dataParams)}`);
            let esOneWorld = false;
            let config = getConfig();
            let subsidiaria = null;
            log.debug(proceso, `445. config: ${JSON.stringify(config)} - esOneWorld: ${esOneWorld}`);

            if (config.length > 0)
            {
               esOneWorld = true;
            }

            const idSublist = `item`;
            let params = getParams();

            log.debug(proceso,`360. params: ${JSON.stringify(params)}`);

            if (!isEmpty(params) && !params.error)
            {   
                const recordTransac = record.copy({
                    type: `customsale_ns_deudor_letra`,
                    id: dataParams.idLetraOrigen,
                    isDynamic: true,
                });
                log.debug(proceso,`369. recordTransac: ${JSON.stringify(recordTransac)}`);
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
                            fieldId: `subsidiary`
                        });
                    }
                    log.debug(proceso,`383. idMoneda: ${idMoneda} - idEntity: ${idEntity} - subsidiaria: ${subsidiaria}`);

                    let entityRelaciona = getEntity(idEntity);
                    log.debug(proceso,`386. entityRelaciona: ${entityRelaciona}`);

                    let dataConfig = getItemConfigLetra(subsidiaria);
                    log.debug(proceso,`389. dataConfig: ${JSON.stringify(dataConfig)}`)

                    if (dataConfig.length > 0)
                    {
                        let qtyItem = recordTransac.getLineCount({
                            sublistId: idSublist
                        });
                        log.debug(`396.`,`${proceso} - qtyItem: ${qtyItem}`);

                        for (let k = qtyItem; k > 0; k--)
                        {
                            log.debug(`400.`,`${proceso} - Indice: ${k}`);
                            recordTransac.removeLine({
                                sublistId: idSublist,
                                line: 0,
                                ignoreRecalc: false
                            });
                        }

                        if (!isEmpty(dataConfig[0].idItem))
                        {
                            recordTransac.selectNewLine({
                                sublistId: idSublist
                            });
    
                            recordTransac.setCurrentSublistValue({
                                sublistId: idSublist,
                                fieldId: idSublist,
                                value: dataConfig[0].idItem
                            });
                
                            recordTransac.setCurrentSublistValue({
                                sublistId: idSublist,
                                fieldId: `quantity`,
                                value: 1,
                                ignoreFieldChange: false
                            });
                
                            recordTransac.setCurrentSublistValue({
                                sublistId: idSublist,
                                fieldId: `price`,
                                value: -1
                            });
                
                            recordTransac.setCurrentSublistValue({
                                sublistId: idSublist,
                                fieldId: `grossamt`,
                                value: dataParams.importe
                            });
                
                            recordTransac.getCurrentSublistValue({
                                sublistId: idSublist,
                                fieldId: `amount`
                            });
                
                            recordTransac.setCurrentSublistValue({
                                sublistId: idSublist,
                                fieldId: `amount`,
                                value: dataParams.importe,
                                ignoreFieldChange: false
                            });
                
                            recordTransac.setCurrentSublistValue({
                                sublistId: idSublist,
                                fieldId: `rate`,
                                value: dataParams.importe,
                                ignoreFieldChange: false
                            });
                
                            recordTransac.commitLine({
                                sublistId: idSublist
                            });
        
                            /*let dataEstado = getItemConfigEstado(idMoneda, params.idEstado);
                            let account = null;
                            log.debug(proceso,`464. dataEstado: ${JSON.stringify(dataEstado)}`);
    
                            if (dataEstado.length > 0)
                            {
                                if (entityRelaciona == 'T' || entityRelaciona == true)
                                    account = dataEstado[0].ccr
                                else
                                    account = dataEstado[0].cc
    
                                recordTransac.setValue({
                                    fieldId: `transtatus`,
                                    value: dataEstado[0].idEstado
                                });

                                recordTransac.setValue({
                                    fieldId: `account`,
                                    value: account
                                });*/

                            if (!isEmpty(dataParams.fecha))
                            {
                                recordTransac.setValue({
                                    fieldId: `trandate`,
                                    value: format.parse({value:dataParams.fecha, type: format.Type.DATE})
                                });
                            }

                            if (!isEmpty(dataParams.fechaVencimiento))
                            {
                                recordTransac.setValue({
                                    fieldId: `terms`,
                                    value: ``
                                });
                                
                                recordTransac.setValue({
                                    fieldId: `duedate`,
                                    value: format.parse({value:dataParams.fechaVencimiento, type: format.Type.DATE})
                                });
                            }
                            log.debug(proceso,`498. dataParams.tranid: ${dataParams.tranid}`);
                            if (!isEmpty(dataParams.tranid))
                            {
                                recordTransac.setValue({
                                    fieldId: `tranid`,
                                    value: dataParams.tranid
                                });

                                recordTransac.setValue({
                                    fieldId: `memo`,
                                    value: dataParams.tranid
                                });
                            }

                            recordTransac.setValue({
                                fieldId: `custbody_ptly_letra_gen_ref`,
                                value: false
                            });

                            let id = recordTransac.save(); 
                            
                            if (!isEmpty(id))
                            {
                                record.submitFields({
                                    type: `customsale_ns_deudor_letra`,
                                    id: id,
                                    values: {
                                        tranid: dataParams.tranid,
                                        custbody_ptly_nro_letra_origen: dataParams.tranid
                                    },
                                    options: {
                                        enableSourcing: false,
                                        ignoreMandatoryFields : true
                                    }
                                });
                            }
                            responseObj.idRec = id;
                            /*}
                            else
                            {
                                responseObj.error = true;
                                responseObj.mensaje = `Error al cargar configuración de estados de transacción para setear cuenta contable y estado. Moneda ID: ${idMoneda} - Estado ID: ${params.idEstado} - ID Transaccion ${dataParams.id}`;
                            }*/
                        }
                        else
                        {
                            responseObj.error = true;
                            responseObj.mensaje = `No se generó transacción dado que no se encontró item a especificar en la transacción - Registro de Renovacion Detalle ID: ${dataParams.id}`;
                        }
                    }
                    else
                    {
                        responseObj.error = true;
                        responseObj.mensaje = `No se generó transacción dado que no se encontró configuración respectiva - Registro de Renovacion Detalle ID: ${dataParams.id}`;
                    }
                }
                else
                {
                    responseObj.error = true;
                    responseObj.mensaje = `Error al realizar copy de la transacción - Registro "Letra - Renovación / Refinanciación Det" ID: ${dataParams.id}`;
                }
            }
            else
            {
                respuesta.error = true;
                responseObj.mensaje = `Error al cargar los parametros del script en funcion "copyTrans" - Detalle: ${JSON.stringify(params)}`;
            }
        }
        catch(e)
        {
            responseObj.error = true;
            responseObj.mensaje = `Excepcion inesperada al crear transacción de Letra Deudores, Registro "Letra - Renovación / Refinanciación Det" ID: ${dataParams.id} - Detalles: ${JSON.stringify(e.message)}`;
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

    let updLogDet = (data, error, mensaje, idTransGen) => {

        let responseObj = { error: false, mensaje: ``, idRec: null };
        let id = null;

        try
        {
            const recordRenDet = record.load({
                type: `customrecord_ptly_letra_ren_ref_d`,
                id: data.id,
                isDynamic: true
            });

            if (!isEmpty(recordRenDet))
            {
                if (error)
                {   
                    recordRenDet.setValue({
                        fieldId: `custrecord_ptly_letra_ren_ref_d_det_proc`,
                        value: mensaje
                    });
                }
                else
                {

                    recordRenDet.setValue({
                        fieldId: `custrecord_ptly_letra_ren_ref_d_trans`,
                        value: idTransGen
                    });

                    recordRenDet.setValue({
                        fieldId: `custrecord_ptly_letra_ren_ref_d_det_proc`,
                        value: mensaje
                    });
                }

                id = recordRenDet.save();
            }

            responseObj.idRec = id;
        }
        catch(e)
        {
            responseObj.error = true;
            responseObj.mensaje = `Excepcion inesperada al actualizar "Letra - Renovación / Refinanciación Det" ID: ${data.id} - Detalles: ${JSON.stringify(e)}`;
        }

        return responseObj;			
    }

    let getItemConfigLetra = (idSubsidiaria) => {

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
            data.push(objeto);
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

    let getConfig = () => {
 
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

    let getParams = () => {
        
        let response = { error: false, mensaje:``, contextocrear:``, contextomodificar:`` };
        
        try {
            let currScript = runtime.getCurrentScript();
            response.idProceso = currScript.getParameter(`custscript_ptly_letra_ren_ref_upd_mr_1`);
            response.idEstadoOK = currScript.getParameter(`custscript_ptly_letra_ren_ref_upd_mr_2`);
            response.idEstadoErr = currScript.getParameter(`custscript_ptly_letra_ren_ref_upd_mr_3`);
            response.idEstado = currScript.getParameter(`custscript_ptly_letra_ren_ref_upd_mr_4`);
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