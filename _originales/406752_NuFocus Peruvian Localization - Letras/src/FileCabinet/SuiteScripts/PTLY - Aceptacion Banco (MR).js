/**
 *@NApiVersion 2.1
 *@NScriptType MapReduceScript
 *@NModuleScope Public
 */
 define([`N/record`, `N/search`, `N/runtime`, `N/format`],

 function (record, search, runtime, format) {
 
    const proceso = `PTLY - Aceptacion Banco (MR)`;

     function getInputData() {

        const proceso = "PTLY - Aceptacion Banco - getInputData";
         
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
 
         const proceso = "PTLY - Aceptacion Banco - Map";
 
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
 
         const proceso = "PTLY - Aceptacion Banco - Reduce";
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
                        let resultCreate = crearTrans(data);
                        log.debug(proceso, `94.  resultCreate: `+JSON.stringify(resultCreate));
        
                        if (!resultCreate.error)
                        {                            
                            let resultUpd = updLog(data, resultCreate, false, ``);

                            log.debug(proceso, `100.  resultUpd: `+JSON.stringify(resultUpd));

                            if (!resultUpd.error)
                            {   
                                let obj = {};
                                obj.idLog = data.id;
                                context.write(context.key, JSON.stringify(obj));
                            }
                            else
                            {
                                log.error(proceso, `110. Error al actualizar registro Letra Detalle ID: ${data.idLetraDet} - Letra ID: ${data.idLetra} - Detalles: ${resultUpd.mensaje}`);
                            }
                        }
                        else
                        {
                            let mensaje = `Error al crear transaccion de Canje de Letra, Letra - Proceso Log ID: ${data.id} - Detalles: ${resultCreate.mensaje}`;
                            let resultUpd = updLog(data, resultCreate, true, mensaje);
                            log.debug(proceso, `117.  resultUpd: `+JSON.stringify(resultUpd));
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
 
         const proceso = `PTLY - Aceptacion Banco - Summarize`;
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
                    id: `customsearch_ptly_letra_proc_log_det_2`
                });
 
                let filtroProceso = search.createFilter({
                    name: `custrecord_ptly_letra_proc_log_tipo`,
                    join: `custrecord_ptly_letra_proc_log_d_id`,
                    operator: search.Operator.IS,
                    values: params.idProceso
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
                     log.debug(proceso, `207. idLog: ${idLog}`);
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
                    objeto.importe = completeResultSet[i].getValue({name: resultSearch.columns[2]});
                    objeto.idsLetrasDet = completeResultSet[i].getValue({name: resultSearch.columns[3]});
                    objeto.fecha = completeResultSet[i].getValue({name: resultSearch.columns[4]});
                    objeto.idInvoices = completeResultSet[i].getValue({name: resultSearch.columns[5]});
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

        let idsLetrasDet = params.idsLetrasDet.split(",");

        if (!isEmpty(idsLetrasDet))
        {
            if (idsLetrasDet.length > 0)
            {
                let filtroId = search.createFilter({
                    name: `internalid`,
                    operator: search.Operator.IS,
                    values: idsLetrasDet[0]
                });
                saveSearch.filters.push(filtroId);
            }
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

    let updLog = (data, objCreate, error, mensaje) => {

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
                    id: data.id,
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
                            fieldId: `custrecord_ptly_letra_proc_log_trans_gen`,
                            value: objCreate.idRec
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

    let crearTrans = (dataLog) => {

        let responseObj = { error: false, mensaje: ``, idRec: null };
        let saveRecord = false;

        try
        {
            log.debug(proceso, `409. dataLog: ${JSON.stringify(dataLog)}`);
            let dataTrans = getDataTrans(dataLog);

            log.debug(proceso, `412. dataTrans: ${JSON.stringify(dataTrans)}`);

            if (dataTrans.length > 0)
            {
                let params = getParams();

                log.debug(proceso,`418. params: ${JSON.stringify(params)}`);
    
                if (!isEmpty(params) && !params.error)
                {
                    const idSublist = `item`;
                    const idSublistC = `apply`;
    
                    const recordTransac = record.create({
                        type: `customsale_ns_aceptacion_banco`,
                        isDynamic: true,
                    });
                    log.debug(proceso, `429. recordTransac: ${JSON.stringify(recordTransac)}`);

                    if (!isEmpty(recordTransac))
                    {
                        const data = dataTrans[0];
                        log.debug(proceso, `434. data: ${JSON.stringify(data)}`);
    
                        let subsidiaria = null;
                        
                        recordTransac.setValue({
                            fieldId: `entity`,
                            value: data.idCliente
                        });

                        if(__isSuiteTaxEnabled()){
                          recordTransac.setValue({
                              fieldId: `taxdetailsoverride`,
                              value: true
                          });
                        }
        
                        if (!isEmpty(data.idSubsidiaria))
                        {
                            subsidiaria = data.idSubsidiaria;
        
                            recordTransac.setValue({
                                fieldId: `subsidiary`,
                                value: subsidiaria
                            });
                        }
        
                        recordTransac.setValue({
                            fieldId: `currency`,
                            value: data.idMoneda
                        });
        
                        if (!isEmpty(data.idUbicacion))
                        {
                            recordTransac.setValue({
                                fieldId: `location`,
                                value: data.idUbicacion
                            });
                        }
        
                        if (!isEmpty(data.idDepartamento))
                        {
                            recordTransac.setValue({
                                fieldId: `department`,
                                value: data.idDepartamento
                            });
                        }
        
                        if (!isEmpty(data.idClase))
                        {
                            recordTransac.setValue({
                                fieldId: `class`,
                                value: data.idClase
                            });
                        }
                           
                        if (!isEmpty(dataLog.fecha))
                        {
                            recordTransac.setValue({
                                fieldId: `trandate`,
                                value: format.parse({value:dataLog.fecha, type: format.Type.DATE})
                            });
                        }

                        log.debug(proceso,`498`)
                        let dataAcc = getAccount(dataLog);
                        log.debug(proceso,`500. dataAcc: ${JSON.stringify(dataAcc)}`)
        
                        if (dataAcc.length > 0)
                        {
                            if (!isEmpty(dataAcc[0]))
                            {
                                recordTransac.setValue({
                                    fieldId: `account`,
                                    value: dataAcc[0]
                                });
    
                                let dataConfig = getItemConfigLetra(subsidiaria);
                                log.debug(proceso,`502. dataConfig: ${JSON.stringify(dataConfig)}`)
                
                                if (dataConfig.length > 0)
                                {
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
                                            value: dataLog.importe
                                        });
                            
                                        recordTransac.getCurrentSublistValue({
                                            sublistId: idSublist,
                                            fieldId: `amount`
                                        });
                            
                                        recordTransac.setCurrentSublistValue({
                                            sublistId: idSublist,
                                            fieldId: `amount`,
                                            value: dataLog.importe,
                                            ignoreFieldChange: false
                                        });
                            
                                        recordTransac.setCurrentSublistValue({
                                            sublistId: idSublist,
                                            fieldId: `rate`,
                                            value: dataLog.importe,
                                            ignoreFieldChange: false
                                        });
                            
                                        recordTransac.commitLine({
                                            sublistId: idSublist
                                        });
    
                                        let arrLetrasDet = null;
                                        arrLetrasDet = dataLog.idsLetrasDet.toString().split(`,`);
    
                                        log.debug(proceso, `563. arrLetrasDet: ${JSON.stringify(arrLetrasDet)}`);
                                        let countLinesCredit = recordTransac.getLineCount({ sublistId: idSublistC });
                                        log.debug(proceso, `565 - countLinesCredit: ${countLinesCredit}`);
                                
                                        for (k = 0; k < countLinesCredit; k++)
                                        {
                                            recordTransac.selectLine({
                                                sublistId: idSublistC,
                                                line: k
                                            });
                                
                                            let docNumber = recordTransac.getCurrentSublistValue({
                                                sublistId: idSublistC,
                                                fieldId: 'doc'
                                            });
                                            log.debug(proceso, `578 - docNumber: ${docNumber}`);
                                            let result = arrLetrasDet.filter(element => element == docNumber);
                                            log.debug(proceso, `580 - result: ${JSON.stringify(result)}`);
                
                                            if (docNumber == result[0])
                                            {
                                                saveRecord = true;
                
                                                recordTransac.setCurrentSublistValue({
                                                    sublistId: idSublistC,
                                                    fieldId: 'apply',
                                                    value: false,
                                                    ignoreFieldChange: false
                                                });
                
                                                recordTransac.setCurrentSublistValue({
                                                    sublistId: idSublistC,
                                                    fieldId: 'apply',
                                                    value: true,
                                                    ignoreFieldChange: false
                                                });
                
                                                recordTransac.commitLine({
                                                    sublistId: idSublistC
                                                });
                                            }
                                        }
    
                                        if (saveRecord)
                                        {
                                            let id = recordTransac.save();                        
                                            responseObj.idRec = id;  
                                        }
                                        else
                                        {
                                            responseObj.error = true;
                                            responseObj.mensaje = `No se genero transacción porque no se pudo aplicar credito, Letra - Proceso Log ID: ${dataLog.id}`;
                                        }
                                    }
                                    else
                                    {
                                        responseObj.error = true;
                                        responseObj.mensaje = `No se generó transacción dado que no se encontró item a especificar en la transacción - Letra - Proceso Log ID: ${dataLog.id}`;
                                    }
                                }
                                else
                                {
                                    responseObj.error = true;
                                    responseObj.mensaje = `No se generó transacción dado que no se encontró configuración respectiva - Letra - Proceso Log ID: ${dataLog.id}`;
                                }
                            }
                            else
                            {
                                responseObj.error = true;
                                responseObj.mensaje = `No se generó transacción dado que no se encontró la cuenta contable a especificar en la transacción - Letra - Proceso Log ID: ${dataLog.id}`;
                            }
                        }
                        else
                        {
                            responseObj.error = true;
                            responseObj.mensaje = `No se generó transacción dado que no se encontró información de la cuenta contable a especificar en la transacción - Letra - Proceso Log ID: ${dataLog.id}`;
                        }
                    }
                    else
                    {
                        responseObj.error = true;
                        responseObj.mensaje = `Error al crear transaccion de Aceptacion de Banco - Letra ID: ${dataLog.id}`;
                    }
                }
                else
                {
                    responseObj.error = true;
                    responseObj.mensaje = `Error al cargar los parametros del script para crear transaccion Letra - Proceso Log ID: ${dataLog.id}`;                
                }
            }
            else
            {
                responseObj.error = true;
                responseObj.mensaje = `Error al cargar datos para generar la transacción - Letra - Proceso Log ID: ${dataLog.id}`;
            }
        }
        catch(e)
        {
            responseObj.error = true;
            responseObj.mensaje = `Excepcion inesperada al crear transacción de Canje de Letra, Letra - Proceso Log ID: ${dataLog.id} - Detalles: ${JSON.stringify(e.message)}`;
        }

        return responseObj;			
    }

    function __isSuiteTaxEnabled() {

        var isEnabled = runtime.isFeatureInEffect({ feature: 'tax_overhauling' })

        return isEnabled == 'T' || isEnabled == true ? true : false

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

    let getAccount = (params) => {

        let data = [];

        let idsLetrasDet = params.idsLetrasDet.split(",");

        if (!isEmpty(idsLetrasDet))
        {
            if (idsLetrasDet.length > 0)
            {
                let accountObj = search.lookupFields({
                    type: `customsale_ns_deudor_letra`,
                    id: idsLetrasDet[0],
                    columns: ['account']
                });
            
                if (!isEmpty(accountObj))
                {
                    if (accountObj.account.length > 0)
                        data.push(accountObj.account[0].value);    
                }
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
            response.idProceso = currScript.getParameter(`custscript_ptly_acep_banco_mr_1`);
            response.idEstadoOK = currScript.getParameter(`custscript_ptly_acep_banco_mr_2`);
            response.idEstadoErr = currScript.getParameter(`custscript_ptly_acep_banco_mr_3`);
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