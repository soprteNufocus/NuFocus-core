/**
 *@NApiVersion 2.1
 *@NScriptType MapReduceScript
 *@NModuleScope Public
 */
 define([`N/record`, `N/search`, `N/runtime`, `N/format`],

 function (record, search, runtime, format) {
 
    const proceso = `PTLY - Letras Validacion Banco (MR)`;

     function getInputData() {

        const proceso = `PTLY - Letras Validacion Banco - getInputData`;
         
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
 
         const proceso = `PTLY - Letras Validacion Banco - Map`;
 
         log.debug(proceso, `Map - INICIO`);
 
         try
         {
             let result = JSON.parse(context.value);
             log.debug(proceso, `Map - Datos a procesar: ${JSON.stringify(result)}`);
 
             if (!isEmpty(result))
             {
                let key = result.idLogDet;
                context.write(key, JSON.stringify(result));
             }
         }
         catch (e)
         {
             log.error(proceso, `Excepción inesperada map detalles: ${JSON.stringify(e)}`);
         }
         log.debug(proceso, `Map - FIN`);
     }
 
     function reduce(context) {
 
        const proceso = "PTLY - Letras Validacion Banco - Reduce";
        const script = runtime.getCurrentScript();

        log.debug(proceso, `Reduce - INICIO`);
        log.debug(proceso, `76. Remaining usage: ${script.getRemainingUsage()} - time ${new Date()}`);

        let respuesta = { error: false, message:``, key: context.key, data: {} };
        let mensaje = ``;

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
                            let resultCopy = copyTrans(data);
                            log.debug(proceso, `99. resultCopy: `+JSON.stringify(resultCopy));

                            if (!resultCopy.error)
                            {
                                let resultUpdDet = updLogDet(data, false, ``, resultCopy.idRec, resultCreate.idRec);
                                log.debug(proceso, `104.  resultUpdDet: ${JSON.stringify(resultUpdDet)}`);

                                if (!resultUpdDet.error)
                                {
                                    let obj = {};
                                    obj.id = data.id;
                                    obj.idLog = data.idLog;
                                    obj.idLogDet = data.idLogDet;
                                    context.write(context.key, JSON.stringify(obj));

                                    let dataLetraPend = getLetrasPendientes(data.idLog);
                                    log.debug(proceso, `115.  dataLetraPend: ${JSON.stringify(dataLetraPend)} - dataLetraPend.length: ${dataLetraPend.length}`);
        
                                    if (dataLetraPend.length == 0)
                                    {
                                        let resultupdLog = updLog(data, false, ``);
                                        log.debug(proceso, `120.  resultupdLog: ${JSON.stringify(resultupdLog)}`);
                                    }
                                }
                                else
                                {
                                    log.error(proceso, `125. Error al actualizar registro Letra Proceso Detalle Log ID: ${data.idLogDet} - Detalles: ${resultUpdDet.mensaje}`);
                                }
                            }
                            else
                            {
                                let mensaje = `Error al realizar copia de transaccion de Letra Deudores, Letra ID: ${data.id} - Detalles: ${resultCopy.mensaje}`;
                                let resultupdLogDet = updLogDet(data, true, mensaje);
                                log.debug(proceso, `132.  resultupdLogDet: ${JSON.stringify(resultupdLogDet)}`);
                                log.error(proceso, mensaje);
                                if (!resultupdLogDet.error)
                                {
                                    let resultupdLog = updLog(data, true, `Error al procesar las transacciones, por favor verifique el error por cada registro de "Letra - Proceso Log Detalle".`);
                                    log.debug(proceso, `137.  resultupdLog: ${JSON.stringify(resultupdLog)}`);
                                }
                            }
                       }
                       else
                       {
                           let mensaje = `Error al crear transaccion de Letra En Descuento, Letra - Proceso Log ID: ${data.idLogDet} - Detalles: ${resultCreate.mensaje}`;
                           let resultUpd = updLogDet(data, resultCreate, true, mensaje, false);
                           log.error(proceso, `145.  resultUpd: `+JSON.stringify(resultUpd));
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
            mensaje = `Excepcion inesperada reduce - Detalle: ${JSON.stringify(e)}`;
            respuesta.message = mensaje;
            log.error(`Reduce error - `, mensaje);
        }
        log.debug(proceso, `Reduce - FIN`);
    }
 
    function summarize(summary) {
 
        const proceso = `PTLY - Letras Validacion Banco - Summarize`;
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
 
            log.debug(proceso,`212. params: ${JSON.stringify(params)} - idLog: ${idLog}`);
 
            if (!isEmpty(params) && !params.error)
            {
                let saveSearch = search.load({
                    id: `customsearch_ptly_letra_proc_log_det_2_2`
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
                    objeto.idLog = completeResultSet[i].getValue({name: resultSearch.columns[2]});
                    objeto.idLogDet = completeResultSet[i].getValue({name: resultSearch.columns[1]});
                    objeto.idLetra = completeResultSet[i].getValue({name: resultSearch.columns[0]});
                    objeto.fecha = completeResultSet[i].getValue({name: resultSearch.columns[6]});
                    objeto.importeLetra = completeResultSet[i].getValue({name: resultSearch.columns[8]});
                    objeto.idInvoices = completeResultSet[i].getValue({name: resultSearch.columns[7]});
                    objeto.tranid = completeResultSet[i].getValue({name: resultSearch.columns[9]});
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
            id: `customsearch_ptly_letras_acep_bco`
        });

        let idLetra = params.idLetra;

        if (!isEmpty(idLetra))
        {
            let filtroId = search.createFilter({
                name: `internalid`,
                operator: search.Operator.IS,
                values: idLetra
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
            objeto.idCliente = completeResultSet[i].getValue({name: resultSearch.columns[6]});
            objeto.idMoneda = completeResultSet[i].getValue({name: resultSearch.columns[7]});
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
            responseObj.mensaje = `Excepcion inesperada en updLog al actualizar Letra ID ${data.id} - Detalles: ${JSON.stringify(e.message)}`;
        }

        return responseObj;			
    }

    let crearTrans = (dataLog) => {

        let responseObj = { error: false, mensaje: ``, idRec: null };
        let saveRecord = false;

        try
        {
            log.debug(proceso, `440. dataLog: ${JSON.stringify(dataLog)}`);
            let dataTrans = getDataTrans(dataLog);

            log.debug(proceso, `443. dataTrans: ${JSON.stringify(dataTrans)}`);

            if (dataTrans.length > 0)
            {
                let params = getParams();
                log.debug(proceso,`448. params: ${JSON.stringify(params)}`);
    
                if (!isEmpty(params) && !params.error)
                {
                    const idSublist = `item`;
                    const idSublistC = `apply`;
    
                    const recordTransac = record.create({
                        type: `customsale_ns_desc_letras`,
                        isDynamic: true,
                    });

                    const data = dataTrans[0];
                    log.debug(proceso, `461. data: ${JSON.stringify(data)}`);

                    let subsidiaria = null;
                    
                    recordTransac.setValue({
                        fieldId: `entity`,
                        value: data.idCliente
                    });
    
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

                    let dataAcc = getAccount(dataLog.idLetra);
                    log.debug(proceso,`518. dataAcc: ${JSON.stringify(dataAcc)}`)
    
                    if (dataAcc.length > 0)
                    {
                        if (!isEmpty(dataAcc[0]))
                        {
                            recordTransac.setValue({
                                fieldId: `account`,
                                value: dataAcc[0]
                            });

                            let dataConfig = getItemConfigLetra(subsidiaria);
                            log.debug(proceso,`530. dataConfig: ${JSON.stringify(dataConfig)}`)
            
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
                                        value: dataLog.importeLetra
                                    });
                        
                                    recordTransac.getCurrentSublistValue({
                                        sublistId: idSublist,
                                        fieldId: `amount`
                                    });
                        
                                    recordTransac.setCurrentSublistValue({
                                        sublistId: idSublist,
                                        fieldId: `amount`,
                                        value: dataLog.importeLetra,
                                        ignoreFieldChange: false
                                    });
                        
                                    recordTransac.setCurrentSublistValue({
                                        sublistId: idSublist,
                                        fieldId: `rate`,
                                        value: dataLog.importeLetra,
                                        ignoreFieldChange: false
                                    });
                        
                                    recordTransac.commitLine({
                                        sublistId: idSublist
                                    });

                                    let countLinesCredit = recordTransac.getLineCount({ sublistId: idSublistC });
                                    log.debug(proceso, `589 - countLinesCredit: ${countLinesCredit}`);
                            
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
            
                                        if (docNumber == dataLog.idLetra)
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

                                            recordTransac.setCurrentSublistValue({
                                                sublistId: idSublistC,
                                                fieldId: 'amount',
                                                value: dataLog.importeLetra,
                                                ignoreFieldChange: false
                                            });
            
                                            recordTransac.commitLine({
                                                sublistId: idSublistC
                                            });

                                            log.debug(proceso, `632 - MARCADO docNumber: ${docNumber}`);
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
                                        responseObj.mensaje = `No se generó transacción porque no se pudo aplicar credito, por favor verifique que las transacciones a las cuales se le debe aplicar el credito no esten pagadas por completo, Letra - Proceso Log ID: ${dataLog.idLogDet}`;
                                    }
                                }
                                else
                                {
                                    responseObj.error = true;
                                    responseObj.mensaje = `No se generó transacción dado que no se encontró item a especificar en la transacción Letras En Descuento - Letra - Proceso Log Detalle ID: ${dataLog.idLogDet}`;
                                }
                            }
                            else
                            {
                                responseObj.error = true;
                                responseObj.mensaje = `No se generó transacción Letras En Descuento dado que no se encontró configuración respectiva - Letra - Proceso Log Detalle ID: ${dataLog.idLogDet}`;
                            }
                        }
                        else
                        {
                            responseObj.error = true;
                            responseObj.mensaje = `No se generó transacción Letras En Descuento dado que no se encontró la cuenta contable a especificar en la transacción - Letra - Proceso Log Detalle ID: ${dataLog.idLogDet}`;
                        }
                    }
                    else
                    {
                        responseObj.error = true;
                        responseObj.mensaje = `No se generó transacción Letras En Descuento dado que no se encontró información de la cuenta contable a especificar en la transacción - Letra - Proceso Log Detalle ID: ${dataLog.idLogDet}`;
                    }
                }
                else
                {
                    responseObj.error = true;
                    responseObj.mensaje = `Error al cargar los parametros del script para crear de Letra En Descuento ID - Letra - Proceso Log Detalle ID: ${dataLog.idLogDet}`;
                }
            }
            else
            {
                responseObj.error = true;
                responseObj.mensaje = `Error al cargar datos para generar la transacción Letras En Descuento - Letra - Proceso Log ID: ${dataLog.id}`;
            }
        }
        catch(e)
        {
            responseObj.error = true;
            responseObj.mensaje = `Excepcion inesperada al crear transacción Letras En Descuento, Letra - Proceso Log ID: ${dataLog.id} - Detalles: ${JSON.stringify(e.message)}`;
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

    let getAccount = (idLetra) => {

        let data = [];

        if (!isEmpty(idLetra))
        {
            let accountObj = search.lookupFields({
                type: `customsale_ns_deudor_letra`,
                id: idLetra,
                columns: ['account']
            });
        
            if (!isEmpty(accountObj))
            {
                if (accountObj.account.length > 0)
                    data.push(accountObj.account[0].value);    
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
        
        let response = { error: false, mensaje: ``, idProceso: null, idEstadoOK: null, idEstadoErr: null };
        
        try {
            let currScript = runtime.getCurrentScript();
            response.idProceso = currScript.getParameter(`custscript_ptly_val_banco_mr_1`);
            response.idEstadoOK = currScript.getParameter(`custscript_ptly_val_banco_mr_2`);
            response.idEstadoErr = currScript.getParameter(`custscript_ptly_val_banco_mr_3`);
            response.idEstado = currScript.getParameter(`custscript_ptly_val_banco_mr_4`);
        } catch (e) {
            response.error = true;
            response.mensaje = `Netsuite Error - Excepción:  ${e.message}`;
        }

        return response;
    }

    let updLogDet = (data, error, mensaje, idLetraGen, idCredito) => {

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
                        fieldId: `custrecord_ptly_letra_proc_log_d_credit`,
                        value: idCredito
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

    let copyTrans = (dataLog) => {

        let responseObj = { error: false, mensaje: ``, idRec: null };

        try
        {
            log.debug(proceso, `881. dataLog: ${JSON.stringify(dataLog)}`);
            let esOneWorld = false;
            let config = getConfig();
            let subsidiaria = null;
            log.debug(proceso, `885. config: ${JSON.stringify(config)} - esOneWorld: ${esOneWorld}`);

            if (config.length > 0)
            {
               esOneWorld = true;
            }

            let params = getParams();

            log.debug(proceso,`894. params: ${JSON.stringify(params)}`);

            if (!isEmpty(params) && !params.error)
            {   
                const recordTransac = record.copy({
                    type: `customsale_ns_deudor_letra`,
                    id: dataLog.idLetra,
                    isDynamic: true,
                });
                log.debug(proceso,`903. recordTransac: ${JSON.stringify(recordTransac)}`);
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
                    log.debug(proceso,`920. idMoneda: ${idMoneda} - idEntity: ${idEntity}`);

                    let entityRelaciona = getEntity(idEntity);

                    log.debug(proceso,`924. entityRelaciona: ${entityRelaciona}`);

                    if (!isEmpty(idMoneda))
                    {
                        let dataEstado = getItemConfigEstado(idMoneda, params.idEstado);
                        let account = null;
                        log.debug(proceso,`930. dataEstado: ${JSON.stringify(dataEstado)}`);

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

                            recordTransac.setValue({
                                fieldId: `custbody_ns_num_planilla_letra`,
                                value: ``
                            });

                            recordTransac.setValue({
                                fieldId: `custbodynufocus_cod_banco`,
                                value: ``
                            });

                            let dataConfig = getConfigLetra(subsidiaria);

                            if (dataConfig.length > 0)
                            {
                                id = recordTransac.save();

                                log.debug(proceso,`986. id: ${id}`);
    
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
                                        log.debug(proceso,`1003. idAux: ${idAux}`);
                                        responseObj.idRec = id;
                                    }
                                    else
                                    {
                                        responseObj.error = true;
                                        responseObj.mensaje = `No se pudo generar copiar transacción porque no esta configurado el prefijo de la transaccion Letra Deudores ID: ${dataLog.idLetra}`;
                                    }
                                }
                                else
                                {
                                    responseObj.error = true;
                                    responseObj.mensaje = `No se pudo generar el numero de letra porque no se pudo obtener el numero de la letra origen campo "Numero Letra Origen" nulo - Letra Deudores ID ${dataLog.idLetra}`;
                                }
                            }
                        }
                        else
                        {
                            responseObj.error = true;
                            responseObj.mensaje = `Error al cargar configuración de estados de transacción para setear cuenta contable y estado. Moneda ID: ${idMoneda} - Estado ID: ${params.idEstado} - Letra Deudores ID: ${dataLog.idLetra}`;
                        }
                    }
                }
                else
                {
                    responseObj.error = true;
                    responseObj.mensaje = `Error al realizar copy de la transacción - Letra Deudores ID: ${dataLog.idLetra}`;
                }
            }
        }
        catch(e)
        {
            responseObj.error = true;
            responseObj.mensaje = `Excepcion inesperada al copiar transacción de Letra Deudores con ID: ${dataLog.idLetra}, Letra - Proceso Log Detalle: ${dataLog.idLogDet} - Detalles: ${JSON.stringify(e.message)}`;
        }
        return responseObj;			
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
            objeto.prefijoTrans = completeResultSet[j].getValue(resultSearch.columns[12]);//VALIDACION BANCO
            data.push(objeto);
        }

        return data;
    }

     return {
         getInputData: getInputData,
         map: map,
         reduce: reduce,
         summarize: summarize
     }
 });