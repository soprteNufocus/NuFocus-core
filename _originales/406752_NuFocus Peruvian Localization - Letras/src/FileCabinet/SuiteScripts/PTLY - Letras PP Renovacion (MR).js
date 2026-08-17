/**
 *@NApiVersion 2.1
 *@NScriptType MapReduceScript
 *@NModuleScope Public
 */
 define([`N/record`, `N/search`, `N/runtime`, `N/format`],

 function (record, search, runtime, format) {
 
     let getInputData = () => {
         
         const proceso = `PTLY - Letras PP Renovacion (MR)`;
         let dataProcesar = [];
 
         log.audit(proceso, `GetInputData - INICIO`);
 
         try
         {
             let data = getDetails();
 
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
 
     let map = (context) => {
 
         const proceso = `PTLY - Letras PP Renovacion - Map`;
 
         log.debug(proceso, `Map - INICIO`);
 
         try
         {
             let result = JSON.parse(context.value);
             log.debug(proceso, `Map - Datos a procesar: `+JSON.stringify(result));
 
             if (!isEmpty(result))
             {
                let key = `${result.idRenov}.${result.idRenovDet}`;
                context.write(key, JSON.stringify(result));
             }
         }
         catch (e)
         {
             log.error(proceso, `Excepción: ${JSON.stringify(e.message)}`);
         }
         log.debug(proceso, `Map - FIN`);
     }
 
     let reduce = (context) => {
 
         const proceso = `PTLY - Letras PP Renovacion - Reduce`;
         const script = runtime.getCurrentScript();

         log.debug(proceso, `Reduce - INICIO`);
         log.debug(proceso, `73. Remaining usage: ${script.getRemainingUsage()} - time ${new Date()}`);
 
         let respuesta = { error: false, message:``, key: context.key, data: {} };
         let mensaje = ``;

         try
         {
             log.debug(proceso, `80. Reduce - Key : ${context.key} - Context Values : ${context.values}`);
 
             if (!isEmpty(context.values) && context.values.length > 0)
             {
                 for (let k = 0; k < context.values.length; k++)
                 {
                     let data = JSON.parse(context.values[k]);

                     try
                     {
                        let resultCreate = copyTrans(data);
                        log.debug(proceso, `91.  resultCreate: ${JSON.stringify(resultCreate)}`);

                        let resultPayment = createPayment(data, resultCreate.idRec);
                        log.debug(proceso, `94.  resultPayment: ${JSON.stringify(resultPayment)}`);
        
                        if (!resultCreate.error)
                        {
                            let resultUpd = updRenovDet(data, resultCreate.idRec, false, ``);
                            log.debug(proceso, `99.  resultUpd: ${JSON.stringify(resultUpd)}`);

                            if (!resultUpd.error)
                            {
                                let obj = {};
                                obj.idRenov = data.idRenov;
                                obj.idRenovDet = data.idRenovDet;
                                obj.idLetraTransac = resultCreate.idRec;
                                respuesta.data = obj;
                                context.write(context.key, JSON.stringify(obj));

                                let dataLetraGen = getLetrasGeneradas(data.idRenov);
                                log.debug(proceso, `111.  dataLetraGen: ${JSON.stringify(dataLetraGen)} - data.cantidadLetras: ${data.cantidadLetras}`);

                                if (dataLetraGen.length > 0)
                                {
                                    if (dataLetraGen[0].cantLetrasGen == data.cantidadLetras)
                                    {
                                        let resultUpdLetra = updRenov(data, false, ``);
                                        log.debug(proceso, `118.  resultUpdLetra: ${JSON.stringify(resultUpdLetra)}`);
                                    }
                                }
                            }
                            else
                            {
                                log.error(proceso, `124. Error al actualizar registro Renovacion Detalle ID: ${data.idRenovDet} - Renovacion ID: ${data.idRenov} - Detalles: ${resultUpd.mensaje}`);
                            }
                        }
                        else
                        {
                            let mensaje = `Error al crear transaccion de Letra para Renovacion ID: ${data.idRenov} - Renovacion Detalle ID: ${data.idRenovDet} - Detalles: ${resultCreate.mensaje}`;
                            let resultUpd = updRenovDet(data, ``, true, mensaje);
                            log.debug(proceso, `131.  resultUpd: `+JSON.stringify(resultUpd));

                            if (!resultUpd.error)
                            {
                                let resultUpdLetra = updRenov(data, true, `Error al generar transacciones de letras, por favor verifique el error por cada registro de detalle.`);
                                log.debug(proceso, `136.  resultUpdLetra: ${JSON.stringify(resultUpdLetra)}`);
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
             mensaje = `Excepcion Inesperada - Mensaje: ` + JSON.stringify(e.message);
             respuesta.detalle_error = mensaje;
             log.error(`Reduce error - `, mensaje);
         }
         log.debug(proceso, `Reduce - FIN`);
     }
 
     let summarize = (summary) => {
 
         const proceso = `PTLY - Letras PP Renovacion - Summarize`;
         dataProcesar = [];
 
         try {
 
             log.debug(proceso, `Inicio - Summarize - summary: `+JSON.stringify(summary));
 
             summary.output.iterator().each(function (key, value)
             {
                 let objResp = JSON.parse(value);
                 if (!isEmpty(objResp))
                 {
                     dataProcesar.push(objResp);
                 }  
                 return true;
             });
 
             log.debug(proceso,`176. dataProcesada: `+JSON.stringify(dataProcesar));
 
             if (dataProcesar.length > 0)
             {
                 for (let i=0; i < dataProcesar.length; i++)
                 {
                     log.debug(proceso,`182. Renovacion ID: ${dataProcesar[i].idRenov} -  Renovacion Detalle ID: ${dataProcesar[i].idRenovDet} - Transaccion generada: ${dataProcesar[i].idLetraTransac}, procesado correctamente.`);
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
 

    let getDetails = () => {
 
        let data = [];
        let params = getParams();
        log.audit(`202`,`params: ${JSON.stringify(params)}`);

        if (!isEmpty(params) && !params.error)
        {
            let ssTransactions = search.load({
                id: `customsearch_ptly_letra_pp_rr_det`
            });

            let filtroProceso = search.createFilter({
                name: `custrecord_ptly_letra_pp_ren_ref_operac`,
                join: `custrecord_ptly_letra_pp_ren_ref_d_rr_id`,
                operator: search.Operator.IS,
                values: params.idProceso
            });
            ssTransactions.filters.push(filtroProceso);
    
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
                objeto.idRenovDet = completeResultSet[j].getValue(resultSearch.columns[0]);
                objeto.idRenov = completeResultSet[j].getValue(resultSearch.columns[1]);
                objeto.idRenovEstado = completeResultSet[j].getValue(resultSearch.columns[2]);
                objeto.idMoneda = completeResultSet[j].getValue(resultSearch.columns[3]);
                objeto.idProveedor = completeResultSet[j].getValue(resultSearch.columns[4]);
                objeto.letraOrig = completeResultSet[j].getValue(resultSearch.columns[5]);
                objeto.terminos = completeResultSet[j].getValue(resultSearch.columns[6]);
                objeto.fecha = completeResultSet[j].getValue(resultSearch.columns[7]);
                objeto.fechaVen = completeResultSet[j].getValue(resultSearch.columns[8]);
                objeto.numero = completeResultSet[j].getValue(resultSearch.columns[9]);
                objeto.montoTotal = completeResultSet[j].getValue(resultSearch.columns[10]);
                objeto.montoLetra = completeResultSet[j].getValue(resultSearch.columns[11]);
                objeto.montoRet = completeResultSet[j].getValue(resultSearch.columns[12]);
                objeto.ccProvRet = completeResultSet[j].getValue(resultSearch.columns[13]);
                objeto.ccPpal = completeResultSet[j].getValue(resultSearch.columns[14]);
                objeto.idSubsidiaria = completeResultSet[j].getValue(resultSearch.columns[15]);
                objeto.cantidadLetras = completeResultSet[j].getValue(resultSearch.columns[16]);
                data.push(objeto);
            }


        }
        else
        {
            respuesta.error = true;
            log.error(`267`,`Error al cargar los parametros del script en funcion "getDetails" - Detalle: ${JSON.stringify(params)}`);
        }

        return data;
    }

    let getLetrasGeneradas = (idRenov) => {
 
        let data = [];
        let ssTransactions = search.load({
            id: `customsearch_ptly_letra_pp_rr_det_2`
        });

        let filtroRenov = search.createFilter({
            name: `custrecord_ptly_letra_pp_ren_ref_d_rr_id`,
            operator: search.Operator.IS,
            values: idRenov
        });
        ssTransactions.filters.push(filtroRenov);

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
            objeto.cantLetrasGen = completeResultSet[j].getValue(resultSearch.columns[0]);
            data.push(objeto);
        }

        return data;
    }

    let getFacturasLetras= (idLetra) => {
 
        let data = [];
        let ssTransactions = search.load({
            id: `customsearch_ptly_letra_pp_fact_relac`
        });

        let filtroLetra = search.createFilter({
            name: `custrecord_ptly_letra_pp_bill_relac_l_pp`,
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

        for (let j = 0; j < completeResultSet.length; j++)
        {
            let objeto = {};
            objeto.idFactura = completeResultSet[j].getValue(resultSearch.columns[0]);
            objeto.montoOriginal = completeResultSet[j].getValue(resultSearch.columns[7]);
            data.push(objeto);
        }

        return data;
    }

    let getFacturasLetrasSum = (idLetra) => {
 
        let data = [];
        let ssTransactions = search.load({
            id: `customsearch_ptly_letra_pp_fact_relac_2`
        });

        let filtroLetra = search.createFilter({
            name: `custrecord_ptly_letra_pp_bill_relac_l_pp`,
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

        for (let j = 0; j < completeResultSet.length; j++)
        {
            let objeto = {};
            objeto.montoOriginalSum = completeResultSet[j].getValue(resultSearch.columns[0]);
            data.push(objeto);
        }

        return data;
    }

    let updRenovDet = (data, idLetraTrans, error, mensaje) => {

        let responseObj = { error: false, mensaje: ``, idRec: null };
        let id = null;

        try
        {
            const recordRenov = record.load({
                type: `customrecord_ptly_letra_pp_ren_ref_d`,
                id: data.idRenovDet,
                isDynamic: true
            });

            if (!isEmpty(recordRenov))
            {
                if (!error)
                {
                    recordRenov.setValue({
                        fieldId: `custrecord_ptly_letra_pp_ren_ref_d_trang`,
                        value: idLetraTrans
                    });
                    
                    recordRenov.setValue({
                        fieldId: `custrecord_ptly_letra_pp_ren_ref_d_d_pro`,
                        value: mensaje
                    });
                }
                else
                {
                    recordRenov.setValue({
                        fieldId: `custrecord_ptly_letra_pp_ren_ref_d_d_pro`,
                        value: mensaje
                    });
                }

                id = recordRenov.save();
            }

            responseObj.idRec = id;
        }
        catch(e)
        {
            responseObj.error = true;
            responseObj.mensaje = `Excepcion inesperada al actualizar Renovacion Detalle ID: ${data.idRenovDet} - Detalles: ${JSON.stringify(e.message)}`;
        }

        return responseObj;			
    }

    let updRenov = (data, error, mensaje) => {

        let responseObj = { error: false, mensaje: ``, idRec: null };
        let id = null;

        try
        {
            let actualizar = true;
            let params = getParams();
            log.audit(`446`,`params: ${JSON.stringify(params)}`);
            if (!isEmpty(params) && !params.error)
            {
                const recordRenov = record.load({
                    type: `customrecord_ptly_letra_pp_ren_ref`,
                    id: data.idRenov,
                    isDynamic: true
                });
    
                if (!isEmpty(recordRenov))
                {
                    if (error)
                    {
                        let estadoActual = recordRenov.getValue({
                            fieldId: `custrecord_ptly_letra_pp_ren_ref_estado`
                        });

                        if (estadoActual == params.estadoError)
                        {
                            actualizar = false;
                        }
                        else
                        {
                            recordRenov.setValue({
                                fieldId: `custrecord_ptly_letra_pp_ren_ref_estado`,
                                value: params.estadoError
                            });
    
                            recordRenov.setValue({
                                fieldId: `custrecord_ptly_letra_pp_ren_ref_det_pro`,
                                value: mensaje
                            });
                        }
                    }
                    else
                    {
                        recordRenov.setValue({
                            fieldId: `custrecord_ptly_letra_pp_ren_ref_estado`,
                            value: params.estadoOk
                        });

                        recordRenov.setValue({
                            fieldId: `custrecord_ptly_letra_pp_ren_ref_det_pro`,
                            value: ``
                        });
                    }

                    if (actualizar)
                    {
                        id = recordRenov.save();
                    }
                }
    
                responseObj.idRec = id;   
            }
            else
            {
                responseObj.error = true;
                responseObj.mensaje = `Error al cargar los parametros del script para actualizar estado de Letra - ID Renovacion ${data.idRenov}`;                
            }
        }
        catch(e)
        {
            responseObj.error = true;
            responseObj.mensaje = `Excepcion inesperada al actualizar Renovacion ID: ${data.idRenov} - Detalles: ${JSON.stringify(e.message)}`;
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
        
        let response = { error: false, mensaje:'', contextocrear:'', contextomodificar:'' };
        
        try {
            var currScript = runtime.getCurrentScript();
            response.estadoOk = currScript.getParameter('custscript_ptly_letra_pp_renov_mr_1');
            response.estadoError = currScript.getParameter('custscript_ptly_letra_pp_renov_mr_2');
            response.idProceso = currScript.getParameter('custscript_ptly_letra_pp_renov_mr_3');
        } catch (e) {
            response.error = true;
            response.mensaje = `Netsuite Error - Excepción: ` + e.message;
        }

        return response;
    }

    let createPayment = (data, idLetra) => {

        let responseObj = { error: false, mensaje: ``, idRec: null };

        try
        {
            //const idSublistFacturas = `recmachcustrecord_ptly_letra_pp_bill_relac_l_pp`;
            const idSublistC = `apply`;
            const recordLetra = record.load({
                type: `customtransaction_ns_letraxp`,
                id: idLetra,
                isDynamic: true,
            });
            //let montoPagarSum = 0.00;
            let arrFacturasDet = [];

            log.debug(`634`,`data: ${JSON.stringify(data)} - idLetra: ${idLetra} - recordLetra: ${JSON.stringify(recordLetra)}`);

            if (!isEmpty(recordLetra))
            {
                let objeto = { idLetra: idLetra, montoPagar: data.montoLetra, tipo: `N` };
                arrFacturasDet.push(objeto);

                let objeto2 = { idLetra: data.letraOrig, montoPagar: data.montoLetra, tipo: `O` };
                arrFacturasDet.push(objeto2);
                log.debug(`587`,`arrFacturasDet: ${JSON.stringify(arrFacturasDet)}`);

                if (arrFacturasDet.length > 0)
                {
                    const recordTransac = record.create({
                        type: record.Type.VENDOR_PAYMENT,
                        isDynamic: true,
                    });
        
                    //CUENTA
                    recordTransac.setValue({
                        fieldId: `apacct`,
                        value: data.ccPpal
                    });
        
                    //PROVEEDOR
                    recordTransac.setValue({
                        fieldId: `entity`,
                        value: data.idProveedor
                    });
        
                    let subsidiaria = null;
        
                    //SUBSIDIARIA
                    if (!isEmpty(data.idSubsidiaria))
                    {
                        subsidiaria = data.idSubsidiaria;
        
                        recordTransac.setValue({
                            fieldId: `subsidiary`,
                            value: subsidiaria
                        });
                    }
                    
                    //MONEDA
                    recordTransac.setValue({
                        fieldId: `currency`,
                        value: data.idMoneda
                    });
        
                    //FECHA
                    recordTransac.setValue({
                        fieldId: `trandate`,
                        value: format.parse({value:data.fecha, type: format.Type.DATE})
                    });
        
                    let contCoincidencias = 0;
                    let countLinesCredit = recordTransac.getLineCount({ sublistId: idSublistC });
                    log.debug(`674`, `countLinesCredit: ${countLinesCredit} - contCoincidencias: ${contCoincidencias}`);
            
                    for (k = 0; k < countLinesCredit; k++)
                    {
                        let apply = false;
                        let monto = 0.00;
                        let updMonto = false;
        
                        recordTransac.selectLine({
                            sublistId: idSublistC,
                            line: k
                        });
            
                        let docNumber = recordTransac.getCurrentSublistValue({
                            sublistId: idSublistC,
                            fieldId: 'doc'
                        });

                        let amount = recordTransac.getCurrentSublistValue({
                            sublistId: idSublistC,
                            fieldId: 'total'
                        });
                        //log.debug(`696`, `Indice: ${k} - docNumber: ${docNumber} amount: ${amount}`);
                        let result = arrFacturasDet.filter(element => ((element.idLetra == docNumber && element.montoPagar == (parseFloat(-1) * amount) && element.tipo == `N`) || ((element.idLetra == docNumber && amount > 0.00 && element.tipo == `O`))));

                        //log.debug(`699`, `Indice: ${k} - result: ${JSON.stringify(result)}`);
                        if (result.length > 0)
                        {
                            if (result[0].tipo == `O`)
                                updMonto = true;

                            apply = true;
                            monto = result[0].montoPagar;
                            //log.debug(`706`, `docNumber: ${docNumber} amount: ${amount} - apply: ${apply} - monto: ${monto} - updMonto: ${updMonto} - result[0].tipo: ${result[0].tipo}`);
                        }
        
                        if (apply)
                        {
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

                            if (updMonto)
                            {
                                recordTransac.setCurrentSublistValue({
                                    sublistId: idSublistC,
                                    fieldId: 'amount',
                                    value: monto,
                                    ignoreFieldChange: false
                                });
                            }
        
                            recordTransac.commitLine({
                                sublistId: idSublistC
                            });
        
                            log.debug(`761`, `k: ${k} - docNumber: ${docNumber} marcada - monto: ${monto} - amount: ${amount} - (parseFloat(-1) * amount): ${(parseFloat(-1) * amount)}`);
                        }
                    }//END FOR
                    
                    let total = recordTransac.getValue({
                        fieldId: `total`
                    });
        
                    log.debug(`769`, `total: ${total}`);
        
                    if (total == 0.00 || total == 0)
                    {
                        let id = recordTransac.save();
                        log.debug(`774`,`VendorPayment ID: ${id}`);
                        responseObj.idRec = id; 
                    }
                }
            }
        }
        catch(e)
        {
            responseObj.error = true;
            responseObj.mensaje = `Excepcion inesperada al crear transacción vendor Payment ID Renovacion: ${data.idRenov} - Detalles: ${JSON.stringify(e.message)}`;
        }

        return responseObj;			
    }

    let copyTrans = (dataParams) => {

        let responseObj = { error: false, mensaje: ``, idRec: null };

        try
        {
            let esOneWorld = false;
            let config = getConfig();
            log.debug(`832`, `config: ${JSON.stringify(config)} - esOneWorld: ${esOneWorld}`);
            log.debug(`833`, `dataParams: ${JSON.stringify(dataParams)}`);
            const idSublist = `line`;
            const recordTransac = record.copy({
                type: `customtransaction_ns_letraxp`,
                id: dataParams.letraOrig,
                isDynamic: true,
            });
            log.debug(`841`,`recordTransac: ${JSON.stringify(recordTransac)}`);

            if (!isEmpty(recordTransac))
            {
                //TRANID
                recordTransac.setValue({
                    fieldId: `tranid`,
                    value: format.parse({value: dataParams.numero, type: format.Type.DATE})
                });
                log.debug(`843`, `data.numero: ${dataParams.numero}`);

                recordTransac.setValue({
                    fieldId: `trandate`,
                    value: format.parse({value: dataParams.fecha, type: format.Type.DATE})
                });

                recordTransac.setValue({
                    fieldId: `custbody_ns_lt_fech_venc`,
                    value: format.parse({value: dataParams.fechaVen, type: format.Type.DATE})
                });

                let qtyItem = recordTransac.getLineCount({
                    sublistId: idSublist
                });
                log.debug(`848`,`qtyItem: ${qtyItem}`);

                //SE REMUEVEN LAS LINEAS DE DETALLE
                for (let k = qtyItem; k > 0; k--)
                {
                    recordTransac.removeLine({
                        sublistId: idSublist,
                        line: 0,
                        ignoreRecalc: false
                    });
                }

                log.debug(`860`,`qty-line: ${recordTransac.getLineCount({sublistId: idSublist})}`);
                if (!isEmpty(dataParams.montoLetra) && dataParams.montoLetra > 0.00)
                {
                    //DEBITO
                    recordTransac.selectNewLine({
                        sublistId: idSublist
                    });
                    recordTransac.setCurrentSublistValue({
                        sublistId: idSublist,
                        fieldId: `account`,
                        value: dataParams.ccPpal
                    });
                    recordTransac.setCurrentSublistValue({
                        sublistId: idSublist,
                        fieldId: `debit`,
                        value: dataParams.montoLetra,
                        ignoreFieldChange: false
                    });
                    recordTransac.setCurrentSublistValue({
                        sublistId: idSublist,
                        fieldId: `entity`,
                        value: dataParams.idProveedor,
                        ignoreFieldChange: false
                    });
                    recordTransac.commitLine({
                        sublistId: idSublist
                    });

                    log.debug(`888`,`qty-line: ${recordTransac.getLineCount({sublistId: idSublist})}`);

                    //CREDITO
                    recordTransac.selectNewLine({
                        sublistId: idSublist
                    });
                    recordTransac.setCurrentSublistValue({
                        sublistId: idSublist,
                        fieldId: `account`,
                        value: dataParams.ccPpal
                    });
                    recordTransac.setCurrentSublistValue({
                        sublistId: idSublist,
                        fieldId: `credit`,
                        value: dataParams.montoLetra,
                        ignoreFieldChange: false
                    });
                    recordTransac.setCurrentSublistValue({
                        sublistId: idSublist,
                        fieldId: `entity`,
                        value: dataParams.idProveedor,
                        ignoreFieldChange: false
                    });
                    recordTransac.commitLine({
                        sublistId: idSublist
                    });

                    log.debug(`915`,`qty-line: ${recordTransac.getLineCount({sublistId: idSublist})}`);
                    //SE ALMACENA CC PRINCIPAL EN CAMPO DE CABECERA
                    recordTransac.setValue({
                        fieldId: `custbody_ptly_letra_pp_ccp`,
                        value: dataParams.ccPpal
                    });

                    if (!isEmpty(dataParams.montoRet) && dataParams.montoRet > 0.00)
                    {
                        //DEBITO
                        recordTransac.selectNewLine({
                            sublistId: idSublist
                        });
                        recordTransac.setCurrentSublistValue({
                            sublistId: idSublist,
                            fieldId: `account`,
                            value: dataParams.ccProvRet
                        });
                        recordTransac.setCurrentSublistValue({
                            sublistId: idSublist,
                            fieldId: `debit`,
                            value: dataParams.montoRet,
                            ignoreFieldChange: false
                        });
                        recordTransac.setCurrentSublistValue({
                            sublistId: idSublist,
                            fieldId: `entity`,
                            value: dataParams.idProveedor,
                            ignoreFieldChange: false
                        });
                        recordTransac.setCurrentSublistValue({
                            sublistId: idSublist,
                            fieldId: `custcol_ptly_letra_pp_linea_retencion`,
                            value: true,
                            ignoreFieldChange: false
                        });
                        recordTransac.commitLine({
                            sublistId: idSublist
                        });
                        log.debug(`948`,`qty-line: ${recordTransac.getLineCount({sublistId: idSublist})}`);

                        //CREDITO
                        recordTransac.selectNewLine({
                            sublistId: idSublist
                        });
                        recordTransac.setCurrentSublistValue({
                            sublistId: idSublist,
                            fieldId: `account`,
                            value: dataParams.ccProvRet
                        });
                        recordTransac.setCurrentSublistValue({
                            sublistId: idSublist,
                            fieldId: `credit`,
                            value: dataParams.montoRet,
                            ignoreFieldChange: false
                        });
                        recordTransac.setCurrentSublistValue({
                            sublistId: idSublist,
                            fieldId: `entity`,
                            value: dataParams.idProveedor,
                            ignoreFieldChange: false
                        });
                        recordTransac.setCurrentSublistValue({
                            sublistId: idSublist,
                            fieldId: `custcol_ptly_letra_pp_linea_retencion`,
                            value: true,
                            ignoreFieldChange: false
                        });
                        recordTransac.commitLine({
                            sublistId: idSublist
                        });    
                        log.debug(`947`,`qty-line: ${recordTransac.getLineCount({sublistId: idSublist})}`);

                        //SE HABILITA MARCA DE RETENCION
                        recordTransac.setValue({
                            fieldId: `custbody_ns_lt_retencion`,
                            value: true
                        });

                        //SE ALMACENA MONTO Y CC DE RETENCION EN CAMPO DE CABECERA
                        recordTransac.setValue({
                            fieldId: `custbody_ptly_letra_pp_ir`,
                            value: dataParams.montoRet
                        });

                        recordTransac.setValue({
                            fieldId: `custbody_ptly_letra_pp_ccpr`,
                            value: dataParams.ccProvRet
                        });
                    }
                        //SE LEVANTA EL DETALLE DE LAS FACTURAS PROVENIENTE DE LA LETRA ORIGINAL PARA GENERAR DETALLE PROPIO
                        let dataFacturas = getFacturasLetras(dataParams.letraOrig);
                        log.debug(`995`,`dataFacturas: ${JSON.stringify(dataFacturas)}`);
                        let dataFacturasSum = getFacturasLetrasSum(dataParams.letraOrig);
                        log.debug(`997`,`dataFacturasSum: ${JSON.stringify(dataFacturasSum)}`);

                        //SI SE UBICA EL DETALLE RESPECTIVO DE LAS FACTURAS VINCULADAS A LA LETRA ORIGINAL
                        if (dataFacturas.length > 0)
                        {
                            //SE GENERA DETALLE PROPIO
                            for (let i=0; i < dataFacturas.length; i++)
                            {
                                const idSublistFacturas = `recmachcustrecord_ptly_letra_pp_bill_relac_l_pp`;
                                recordTransac.selectNewLine({
                                    sublistId: idSublistFacturas
                                });
        
                                //FACTURA
                                recordTransac.setCurrentSublistValue({
                                    sublistId: idSublistFacturas,
                                    fieldId: `custrecord_ptly_letra_pp_bill_relac_bill`,
                                    value: dataFacturas[i].idFactura
                                });

                                let coeficiente = parseFloat(dataFacturas[i].montoOriginal,10) / parseFloat(dataFacturasSum[0].montoOriginalSum,10);
                                let amountPayment = parseFloat(dataParams.montoLetra,10) * parseFloat(coeficiente,10);
                                log.debug(`1019`,`idRenovDet: ${dataParams.idRenovDet} - dataFacturas[i].montoOriginal; ${dataFacturas[i].montoOriginal} - dataFacturasSum[0].montoOriginalSum: ${dataFacturasSum[0].montoOriginalSum} - dataParams.montoLetra: ${dataParams.montoLetra} - dataParams.montoRet: ${dataParams.montoRet} - coeficiente: ${coeficiente} - amountPayment: ${amountPayment}`);
                                //MONTO CANJE
                                recordTransac.setCurrentSublistValue({
                                    sublistId: idSublistFacturas,
                                    fieldId: `custrecord_ptly_letra_pp_bill_relac_mp`,
                                    value: amountPayment
                                });
                    
                                let amountPaymentRet = parseFloat(dataParams.montoRet,10) * parseFloat(coeficiente,10);
                                log.debug(`1028`,`idRenovDet: ${dataParams.idRenovDet} - amountPaymentRet: ${amountPaymentRet}`);

                                //MONTO RETENCION
                                recordTransac.setCurrentSublistValue({
                                    sublistId: idSublistFacturas,
                                    fieldId: `custrecord_ptly_letra_pp_bill_relac_mr`,
                                    value: amountPaymentRet
                                });
                    
                                recordTransac.commitLine({
                                    sublistId: idSublistFacturas
                                });
                            }
                        }

                        recordTransac.setValue({
                            fieldId: `custbody_ptly_letra_pp_gen_renov`,
                            value: true
                        });

                        recordTransac.setValue({
                            fieldId: `custbody_ptly_letra_pp_gen_refin`,
                            value: false
                        });
                        
                        let id = recordTransac.save();
                        log.debug(`1043`,`LETRA ID: ${id}`);

                        responseObj.idRec = id; 
                }
                else
                {
                    responseObj.error = true;
                    responseObj.mensaje = `No se generó transacción dado que no se encontró importe a especificar en lineas de de debito / credito - Renovacion ID: ${data.idRenov} - Renovacion Detalle ID: ${data.idRenovDet} - Detalles: ${JSON.stringify(e.message)}`;
                }
            }
            else
            {
                responseObj.error = true;
                responseObj.mensaje = `Error al realizar copy de la transacción - Registro "Letra - Renovación / Refinanciación Det" ID: ${dataParams.idRenovDet}`;
            }
        }
        catch(e)
        {
            responseObj.error = true;
            responseObj.mensaje = `Excepcion inesperada al crear transacción de Letras Por Pagar, Registro "Letra - Renovación / Refinanciación Det" ID: ${dataParams.idRenovDet} - Detalles: ${JSON.stringify(e.message)}`;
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

     return {
         getInputData: getInputData,
         map: map,
         reduce: reduce,
         summarize: summarize
     }
 });