/**
 *@NApiVersion 2.1
 *@NScriptType MapReduceScript
 *@NModuleScope Public
 */
 define([`N/record`, `N/search`, `N/runtime`, `N/format`],

 function (record, search, runtime, format) {
 
    const proceso = `PTLY - Letras Canje(MR)`;

     function getInputData() {

        const proceso = "PTLY - Letras Canje - getInputData";
         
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
 
         const proceso = "PTLY - Letras Canje - Map";
 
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
             log.error(proceso, `Excepción: ${JSON.stringify(e.message)}`);
         }
         log.debug(proceso, `Map - FIN`);
     }
 
     function reduce(context) {
 
         const proceso = "PTLY - Letras Canje - Reduce";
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
                            let resultUpd = updLogDet(data, resultCreate, false, ``, false);
                            log.debug(proceso, `99.  resultUpd: `+JSON.stringify(resultUpd));

                            if (!resultUpd.error)
                            {   
                                let resultTrans = updTransaccion(data);
                                log.debug(proceso, `104.  resultTrans: ${JSON.stringify(resultTrans)}`);
        
                                if (!resultTrans.error)
                                {
                                    let resultUpd2 = updLogDet(data, null, false, ``, true);
                                    log.debug(proceso, `109.  resultUpd2: `+JSON.stringify(resultUpd2));

                                    if (!resultUpd2.error)
                                    {
                                        let obj = {};
                                        obj.idLog = data.idLog;
                                        obj.idLogDet = data.idLogDet;
                                        context.write(context.key, JSON.stringify(obj));

                                        let dataLetraPend = getLetrasPendientes(data.idLog);
                                        log.debug(proceso, `118.  dataLetraPend: ${JSON.stringify(dataLetraPend)} - dataLetraPend.length: ${dataLetraPend.length}`);
        
                                        if (dataLetraPend.length == 0)
                                        {
                                            let resultupdLog = updLog(data, false, ``);
                                            log.debug(proceso, `123.  resultupdLog: ${JSON.stringify(resultupdLog)}`);
                                        }
                                    }
                                    else
                                    {
                                        log.error(proceso, `128. Error al actualizar registro Letra Proceso Detalle Log ID: ${data.idLogDet} - Detalles: ${resultUpd2.mensaje}`);
                                    }
                                }
                                else
                                {
                                    log.error(proceso, `133. Error al actualizar registro Letra Proceso Detalle Log ID: ${data.idLogDet} - Detalles: ${resultUpd.mensaje}`);
                                }
                            }
                            else
                            {
                                log.error(proceso, `138. Error al actualizar registro Letra Detalle ID: ${data.idLetraDet} - Letra ID: ${data.idLetra} - Detalles: ${resultUpd.mensaje}`);
                            }
                        }
                        else
                        {
                            let mensaje = `Error al crear transaccion de Canje de Letra, Letra - Proceso Log ID: ${data.idLogDet} - Detalles: ${resultCreate.mensaje}`;
                            let resultUpd = updLogDet(data, resultCreate, true, mensaje, false);
                            log.debug(proceso, `145.  resultUpd: `+JSON.stringify(resultUpd));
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
 
         const proceso = `PTLY - Letras Canje - Summarize`;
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

               let filtroRefinaciacion = search.createFilter({
                  name: `custrecord_ptly_letra_proc_log_refinanc`,
                  join: `custrecord_ptly_letra_proc_log_d_id`,
                  operator: search.Operator.IS,
                  values: false
               });
               saveSearch.filters.push(filtroRefinaciacion);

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

    let getDataCanje = (params) => 
    {
       let data = [];

       try
       {            
        let saveSearch = search.load({
            id: `customsearch_ptly_letras_acep_clie`
        });

        //let idsLetrasDet = params.idsLetrasDet.split(",");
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
            objeto.idCliente = completeResultSet[i].getValue({name: resultSearch.columns[4]});
            objeto.idMoneda = completeResultSet[i].getValue({name: resultSearch.columns[5]});
            objeto.idDireccion = completeResultSet[i].getValue({name: resultSearch.columns[6]});
            objeto.idUbicacion = completeResultSet[i].getValue({name: resultSearch.columns[7]});
            objeto.idDepartamento = completeResultSet[i].getValue({name: resultSearch.columns[8]});
            objeto.idClase = completeResultSet[i].getValue({name: resultSearch.columns[9]});
            objeto.idSubsidiaria = completeResultSet[i].getValue({name: resultSearch.columns[10]});
            objeto.empRelacionada = completeResultSet[i].getValue({name: resultSearch.columns[11]});
            data.push(objeto);
        }
        return data;
       }
       catch(e)
       {
           log.error(proceso, `Excepcion en function getDataCanje - Detalles: ${JSON.stringify(e)}`);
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

            log.debug(proceso,`373. params: ${JSON.stringify(params)}`);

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

    let updLogDet = (data, objCreate, error, mensaje, procesado) => {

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
                        value: procesado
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
                        value: procesado
                    });

                    if (!procesado)
                    {
                        recordDetLog.setValue({
                            fieldId: `custrecord_ptly_letra_proc_log_d_credit`,
                            value: objCreate.idRec
                        });
                    }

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

    let crearTrans = (dataLog) => {

        let responseObj = { error: false, mensaje: ``, idRec: null };
        let saveRecord = false;

        try
        {
            log.debug(proceso, `512. dataLog: ${JSON.stringify(dataLog)}`);
            let dataCanje = getDataCanje(dataLog);

            log.debug(proceso, `515. dataCanje: ${JSON.stringify(dataCanje)}`);

            if (dataCanje.length > 0)
            {
                let params = getParams();

                log.debug(proceso,`521. params: ${JSON.stringify(params)}`);
    
                if (!isEmpty(params) && !params.error)
                {
                    const idSublist = `item`;
                    const idSublistC = `apply`;
    
                    const recordTransac = record.create({
                        type: `customsale_ns_canje_letras`,
                        isDynamic: true,
                    });

                    const data = dataCanje[0];
                    log.debug(proceso, `534. data: ${JSON.stringify(data)}`);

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
                    let dataAcc = getAccount(dataLog.idInvoices);
                    log.debug(proceso,`590. dataAcc: ${JSON.stringify(dataAcc)}`)
    
                    if (dataAcc.length > 0)
                    {
                        if (!isEmpty(dataAcc[0]))
                        {
                            recordTransac.setValue({
                                fieldId: `account`,
                                value: dataAcc[0]
                            });                            

                            let dataConfig = getItemConfigLetra(subsidiaria);
                            log.debug(proceso,`602. dataConfig: ${JSON.stringify(dataConfig)}`)
            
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

                                    let arrDataFacturas = getFacturasLetra(dataLog.idLetra);
                                    log.debug(proceso, `661. arrDataFacturas: ${JSON.stringify(arrDataFacturas)}`);

                                    let countLinesCredit = recordTransac.getLineCount({ sublistId: idSublistC });
                                    log.debug(proceso, `664 - countLinesCredit: ${countLinesCredit}`);
                            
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
                                    
                                        let result = arrDataFacturas.filter(element => element.idFactura == docNumber);
            
                                        if (result.length > 0)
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
                                                value: result[0].monto,
                                                ignoreFieldChange: false
                                            });
            
                                            recordTransac.commitLine({
                                                sublistId: idSublistC
                                            });

                                            log.debug(proceso, `709 - MARCADO docNumber: ${docNumber}`);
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
                                    responseObj.mensaje = `No se generó transacción dado que no se encontró item a especificar en la transacción - Letra - Proceso Log ID: ${dataLog.idLogDet}`;
                                }
                            }
                            else
                            {
                                responseObj.error = true;
                                responseObj.mensaje = `No se generó transacción dado que no se encontró configuración respectiva - Letra - Proceso Log ID: ${dataLog.idLogDet}`;
                            }
                        }
                        else
                        {
                            responseObj.error = true;
                            responseObj.mensaje = `No se generó transacción dado que no se encontró la cuenta contable a especificar en la transacción - Letra - Proceso Log ID: ${dataLog.idLogDet}`;
                        }
                    }
                    else
                    {
                        responseObj.error = true;
                        responseObj.mensaje = `No se generó transacción dado que no se encontró información de la cuenta contable a especificar en la transacción - Letra - Proceso Log ID: ${dataLog.idLogDet}`;
                    }
                }
                else
                {
                    responseObj.error = true;
                    responseObj.mensaje = `Error al cargar los parametros del script para crear transaccion Letra - Proceso Log ID: ${dataLog.idLogDet}`;                
                }
            }
            else
            {
                responseObj.error = true;
                responseObj.mensaje = `Error al cargar datos para generar la transacción - Letra - Proceso Log ID: ${dataLog.idLogDet}`;
            }
        }
        catch(e)
        {
            responseObj.error = true;
            responseObj.mensaje = `Excepcion inesperada al crear transacción de Canje de Letra, Letra - Proceso Log ID: ${dataLog.idLogDet} - Detalles: ${JSON.stringify(e.message)}`;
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

    let getAccount = (arrInvoices) => {

        let data = [];
        let arrInvoice = null;
        arrInvoice = arrInvoices.toString().split(`,`);

        if (!isEmpty(arrInvoice))
        {
            if (arrInvoice.length > 0)
            {
                let accountObj = search.lookupFields({
                    type: search.Type.INVOICE,
                    id: arrInvoice[0],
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
            response.idProceso = currScript.getParameter(`custscript_ptly_letra_canje_mr_1`);
            response.idEstadoOK = currScript.getParameter(`custscript_ptly_letra_canje_mr_2`);
            response.idEstadoErr = currScript.getParameter(`custscript_ptly_letra_canje_mr_3`);
            response.idEstadoTrans = currScript.getParameter(`custscript_ptly_letra_canje_mr_4`);
        } catch (e) {
            response.error = true;
            response.mensaje = `Netsuite Error - Excepción:  ${e.message}`;
        }

        return response;
    }

    let getFacturasLetra = (idLetra) => {
 
        let data = [];
        let ssTransactions = search.load({
            id: `customsearch_ptly_letra_det_facturas`
        });

        let filtroLetra = search.createFilter({
            name: `custrecord_ptly_letra_det_fact_letra`,
            operator: search.Operator.IS,
            values: idLetra
        });
        ssTransactions.filters.push(filtroLetra);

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

       //cambio nuevo
            let seen = {};
            for (let j = 0; j < completeResultSet.length; j++) {
                // 🔹 Filtro duplicados por ID interno de la búsqueda (col 0)
                let idInterno = completeResultSet[j].getValue(resultSearch.columns[0]);
                if (seen[idInterno]) {
                    continue;
                }
                seen[idInterno] = true;

                let objeto = {};
                objeto.idFactura = completeResultSet[j].getValue(resultSearch.columns[3]);

                // 🔹 Importe por letra (col 5)
                let importePorLetra = parseFloat(
                    String(completeResultSet[j].getValue(resultSearch.columns[5]) || '0').replace(/,/g, '')
                ) || 0;

                // 🔹 NS Retención/Letra? (col 8)
                let flagRet = completeResultSet[j].getValue(resultSearch.columns[8]);
                let tieneRetencion = (flagRet === true || flagRet === 'T');

                // 🔹 Cálculo mínimo
                objeto.monto = tieneRetencion
                    ? Math.round((importePorLetra * 0.97) * 100) / 100
                    : Math.round(importePorLetra * 100) / 100;

                data.push(objeto);
            }
            //cambio nuevo
       

        return data;
    }

    let updTransaccion = (data) => {

        let responseObj = { error: false, mensaje: ``, idRec: null };
        let id = null;

        try
        {
            let params = getParams();

            log.debug(proceso,`948. params: ${JSON.stringify(params)}`);

            if (!isEmpty(params) && !params.error)
            {
                const recordLetra = record.load({
                    type: `customsale_ns_deudor_letra`,
                    id: data.idLetra,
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
                    log.debug(proceso,`967. idMoneda: ${idMoneda} - idEntity: ${idEntity}`);

                    let entityRelaciona = getEntity(idEntity);

                    log.debug(proceso,`971. entityRelaciona: ${entityRelaciona}`);

                    if (!isEmpty(idMoneda))
                    {
                        let dataEstado = getItemConfigEstado(idMoneda, params.idEstadoTrans);
                        let account = null;
                        log.debug(proceso,`977. dataEstado: ${JSON.stringify(dataEstado)}`);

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

     return {
         getInputData: getInputData,
         map: map,
         reduce: reduce,
         summarize: summarize
     }
 });