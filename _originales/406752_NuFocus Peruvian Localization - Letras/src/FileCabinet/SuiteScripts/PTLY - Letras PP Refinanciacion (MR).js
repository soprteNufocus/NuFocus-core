/**
 *@NApiVersion 2.1
 *@NScriptType MapReduceScript
 *@NModuleScope Public
 */
 define([`N/record`, `N/search`, `N/runtime`, `N/format`],

 function (record, search, runtime, format) {
 
     let getInputData = () => {
         
         const proceso = `PTLY - Letras PP Refinanciación (MR)`;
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
 
         const proceso = `PTLY - Letras PP Refinanciación - Map`;
 
         log.debug(proceso, `Map - INICIO`);
 
         try
         {
             let result = JSON.parse(context.value);
             log.debug(proceso, `Map - Datos a procesar: `+JSON.stringify(result));
 
             if (!isEmpty(result))
             {
                let key = `${result.idRefin}.${result.idRefinDet}`;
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
 
         const proceso = `PTLY - Letras PP Refinanciación - Reduce`;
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

                        if (!resultPayment.error && data.importeND > 0)
                        {
                            let resultPaymentND = createPaymentND(data, resultCreate.idRec);
                            log.debug(proceso, `99.  resultPaymentND: ${JSON.stringify(resultPaymentND)}`);
                        }
        
                        if (!resultCreate.error)
                        {
                            let resultUpd = updRenovDet(data, resultCreate.idRec, false, ``);
                            log.debug(proceso, `105.  resultUpd: ${JSON.stringify(resultUpd)}`);

                            if (!resultUpd.error)
                            {
                                let obj = {};
                                obj.idRefin = data.idRefin;
                                obj.idRefinDet = data.idRefinDet;
                                obj.idLetraTransac = resultCreate.idRec;
                                respuesta.data = obj;
                                context.write(context.key, JSON.stringify(obj));

                                let dataLetraGen = getLetrasGeneradas(data.idRefin);
                                log.debug(proceso, `117.  dataLetraGen: ${JSON.stringify(dataLetraGen)} - data.cantidadLetras: ${data.cantidadLetras}`);

                                if (dataLetraGen.length > 0)
                                {
                                    if (dataLetraGen[0].cantLetrasGen == data.cantidadLetras)
                                    {
                                        let resultUpdLetra = updRenov(data, false, ``);
                                        log.debug(proceso, `124.  resultUpdLetra: ${JSON.stringify(resultUpdLetra)}`);
                                    }
                                }
                            }
                            else
                            {
                                log.error(proceso, `124. Error al actualizar registro Refinanciacion Detalle ID: ${data.idRefinDet} - Renovacion ID: ${data.idRefin} - Detalles: ${resultUpd.mensaje}`);
                            }
                        }
                        else
                        {
                            let mensaje = `Error al crear transaccion de Letra para Renovacion ID: ${data.idRefin} - Refinanciacion Detalle ID: ${data.idRefinDet} - Detalles: ${resultCreate.mensaje}`;
                            let resultUpd = updRenovDet(data, ``, true, mensaje);
                            log.debug(proceso, `137.  resultUpd: `+JSON.stringify(resultUpd));

                            if (!resultUpd.error)
                            {
                                let resultUpdLetra = updRenov(data, true, `Error al generar transacciones de letras, por favor verifique el error por cada registro de detalle.`);
                                log.debug(proceso, `142.  resultUpdLetra: ${JSON.stringify(resultUpdLetra)}`);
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
 
         const proceso = `PTLY - Letras PP Refinanciación - Summarize`;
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
 
             log.debug(proceso,`182. dataProcesada: `+JSON.stringify(dataProcesar));
 
             if (dataProcesar.length > 0)
             {
                 for (let i=0; i < dataProcesar.length; i++)
                 {
                     log.debug(proceso,`188. Renovacion ID: ${dataProcesar[i].idRefin} -  Refinanciacion Detalle ID: ${dataProcesar[i].idRefinDet} - Transaccion generada: ${dataProcesar[i].idLetraTransac}, procesado correctamente.`);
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
                id: `customsearch_ptly_letra_pp_rr_det_3`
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
                objeto.idRefinDet = completeResultSet[j].getValue(resultSearch.columns[0]);
                objeto.idRefin = completeResultSet[j].getValue(resultSearch.columns[1]);
                objeto.idRefinEstado = completeResultSet[j].getValue(resultSearch.columns[2]);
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
                objeto.importeND = completeResultSet[j].getValue(resultSearch.columns[17]);
                objeto.idsND = completeResultSet[j].getValue(resultSearch.columns[18]);
                objeto.importeTotalND = completeResultSet[j].getValue(resultSearch.columns[19]);
                data.push(objeto);
            }


        }
        else
        {
            respuesta.error = true;
            log.error(`269`,`Error al cargar los parametros del script en funcion "getDetails" - Detalle: ${JSON.stringify(params)}`);
        }

        return data;
    }

    let getLetrasGeneradas = (idRefin) => {
 
        let data = [];
        let ssTransactions = search.load({
            id: `customsearch_ptly_letra_pp_rr_det_2`
        });

        let filtroRenov = search.createFilter({
            name: `custrecord_ptly_letra_pp_ren_ref_d_rr_id`,
            operator: search.Operator.IS,
            values: idRefin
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
                id: data.idRefinDet,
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
            responseObj.mensaje = `Excepcion inesperada al actualizar Refinanciacion Detalle ID: ${data.idRefinDet} - Detalles: ${JSON.stringify(e.message)}`;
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
            log.audit(`469`,`params: ${JSON.stringify(params)}`);
            if (!isEmpty(params) && !params.error)
            {
                const recordRenov = record.load({
                    type: `customrecord_ptly_letra_pp_ren_ref`,
                    id: data.idRefin,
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
                responseObj.mensaje = `Error al cargar los parametros del script para actualizar estado de Letra - ID Renovacion ${data.idRefin}`;                
            }
        }
        catch(e)
        {
            responseObj.error = true;
            responseObj.mensaje = `Excepcion inesperada al actualizar Renovacion ID: ${data.idRefin} - Detalles: ${JSON.stringify(e.message)}`;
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
            response.estadoOk = currScript.getParameter('custscript_ptly_letra_pp_refin_mr_1');
            response.estadoError = currScript.getParameter('custscript_ptly_letra_pp_refin_mr_2');
            response.idProceso = currScript.getParameter('custscript_ptly_letra_pp_refin_mr_3');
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
            const idSublistC = `apply`;
            const recordLetra = record.load({
                type: `customtransaction_ns_letraxp`,
                id: idLetra,
                isDynamic: true,
            });
            //let montoPagarSum = 0.00;
            let arrFacturasDet = [];

            log.debug(`607`,`data: ${JSON.stringify(data)} - idLetra: ${idLetra} - recordLetra: ${JSON.stringify(recordLetra)}`);

            if (!isEmpty(recordLetra))
            {
                let objeto = { idLetra: idLetra, montoPagar: data.montoLetra, tipo: `N` };
                arrFacturasDet.push(objeto);

                let objeto2 = { idLetra: data.letraOrig, montoPagar: data.montoLetra, tipo: `O` };
                arrFacturasDet.push(objeto2);
                log.debug(`616`,`arrFacturasDet: ${JSON.stringify(arrFacturasDet)}`);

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
                    log.debug(`664`, `countLinesCredit: ${countLinesCredit} - contCoincidencias: ${contCoincidencias}`);
            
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
                        
                        let result = arrFacturasDet.filter(element => ((element.idLetra == docNumber && element.montoPagar == (parseFloat(-1) * amount) && element.tipo == `N`) || ((element.idLetra == docNumber && amount > 0.00 && element.tipo == `O`))));
                        
                        if (result.length > 0)
                        {
                            if (result[0].tipo == `O`)
                                updMonto = true;
                                apply = true;
                                monto = result[0].montoPagar;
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
        
                            log.debug(`727`, `k: ${k} - docNumber: ${docNumber} marcada - monto: ${monto} - amount: ${amount}`);
                        }
                    }
                    
                    let total = recordTransac.getValue({
                        fieldId: `total`
                    });
        
                    log.debug(`735`, `total: ${total}`);
        
                    if (total == 0.00 || total == 0)
                    {
                        let id = recordTransac.save();
                        log.debug(`740`,`VendorPayment ID: ${id}`);
                        responseObj.idRec = id; 
                    }
                }
            }
        }
        catch(e)
        {
            responseObj.error = true;
            responseObj.mensaje = `Excepcion inesperada al crear transacción vendor Payment ID Renovacion: ${data.idRefin} - Detalles: ${JSON.stringify(e.message)}`;
        }

        return responseObj;			
    }

    let createPaymentND = (data, idLetra) => {

        let responseObj = { error: false, mensaje: ``, idRec: null };

        try
        {
            const idSublistC = `apply`;
            const recordLetra = record.load({
                type: `customtransaction_ns_letraxp`,
                id: idLetra,
                isDynamic: true,
            });
            
            let arrFacturasDet = [];
            let arrayIdNDAux = [];

            log.debug(`771`,`data: ${JSON.stringify(data)} - idLetra: ${idLetra} - recordLetra: ${JSON.stringify(recordLetra)}`);

            if (!isEmpty(data.idsND))
            {
                let arrayIdND = data.idsND.toString().split(`,`);
                arrayIdNDAux = arrayIdND.filter((item,index) => {
                    return arrayIdND.indexOf(item) === index;
                });
            }

            if (arrayIdNDAux.length > 0)
            {
                if (!isEmpty(recordLetra))
                {
                    let objeto = { idLetra: idLetra, montoPagar: data.montoLetra, tipo: `N`, importeND: data.importeND, idsND: data.idsND };
                    arrFacturasDet.push(objeto);

                    let dataND = loadND(data.idsND);
                    log.debug(`790`, `dataND: ${JSON.stringify(dataND)}`);
                    log.debug(`791`, `arrayIdNDAux: ${JSON.stringify(arrayIdNDAux)}`);

                    if (dataND.length > 0)
                    {
                        for (k = 0; k < arrayIdNDAux.length; k++)
                        {
                            let result = dataND.filter(element => element.idND == arrayIdNDAux[k]);
                            log.debug(`798`, `result: ${JSON.stringify(result)}`);
                            if (result.length > 0)
                            {
                                let coeficiente = parseFloat(result[0].amount,10) / parseFloat(data.importeTotalND,10);
                                let importePagar = parseFloat(coeficiente,10) * parseFloat(data.importeND,10);
                                let objeto2 = { idLetra: data.letraOrig, montoPagar: data.montoLetra, tipo: `O`, importeND: importePagar, idsND: arrayIdNDAux[k] };
                                arrFacturasDet.push(objeto2);
                            }
                        }
                    }

                    log.debug(`808`,`arrFacturasDet: ${JSON.stringify(arrFacturasDet)}`);

                    if (arrFacturasDet.length > 0)
                    {
                        const recordTransac = record.create({
                            type: record.Type.VENDOR_PAYMENT,
                            isDynamic: true,
                        });
            
                        let dataAcc = getAccountND(data);
                        log.debug(`804`,`dataAcc: ${JSON.stringify(dataAcc)}`);
                        //CUENTA
                        recordTransac.setValue({
                            fieldId: `apacct`,
                            value: dataAcc[0]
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
                        log.debug(`858`, `countLinesCredit: ${countLinesCredit} - contCoincidencias: ${contCoincidencias}`);
                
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

                            let result = arrFacturasDet.filter(element => ((element.idLetra == docNumber && amount < 0.00 && element.tipo == `N`) || ((element.idsND == docNumber && amount > 0.00 && element.tipo == `O`))));
                            if (result.length > 0)
                            {
                                if (result[0].tipo == `O`)
                                    updMonto = true;

                                apply = true;
                                monto = result[0].importeND;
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
            
                                log.debug(`922`, `k: ${k} - docNumber: ${docNumber} marcada`);
                            }
                        }
                        
                        let total = recordTransac.getValue({
                            fieldId: `total`
                        });
            
                        log.debug(`930`, `total: ${total}`);
            
                        if (total == 0.00 || total == 0)
                        {
                            let id = recordTransac.save();
                            log.debug(`935`,`VendorPayment ID: ${id}`);
                            responseObj.idRec = id; 
                        }
                    }
                }
            }
        }
        catch(e)
        {
            responseObj.error = true;
            responseObj.mensaje = `Excepcion inesperada al crear transacción vendor Payment ID Renovacion: ${data.idRefin} - Detalles: ${JSON.stringify(e.message)}`;
        }

        return responseObj;			
    }

    let copyTrans = (dataParams) => {

        let responseObj = { error: false, mensaje: ``, idRec: null };

        try
        {
            let esOneWorld = false;
            let config = getConfig();
            log.debug(`941`, `config: ${JSON.stringify(config)} - esOneWorld: ${esOneWorld}`);
            log.debug(`942`, `dataParams: ${JSON.stringify(dataParams)}`);
            const idSublist = `line`;
            const recordTransac = record.copy({
                type: `customtransaction_ns_letraxp`,
                id: dataParams.letraOrig,
                isDynamic: true,
            });
            log.debug(`949`,`recordTransac: ${JSON.stringify(recordTransac)}`);

            if (!isEmpty(recordTransac))
            {
                //TRANID
                recordTransac.setValue({
                    fieldId: `tranid`,
                    value: format.parse({value: dataParams.numero, type: format.Type.DATE})
                });
                log.debug(`958`, `data.numero: ${dataParams.numero}`);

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
                log.debug(`973`,`qtyItem: ${qtyItem}`);

                //SE REMUEVEN LAS LINEAS DE DETALLE
                for (let k = qtyItem; k > 0; k--)
                {
                    recordTransac.removeLine({
                        sublistId: idSublist,
                        line: 0,
                        ignoreRecalc: false
                    });
                }

                log.debug(`985`,`qty-line: ${recordTransac.getLineCount({sublistId: idSublist})}`);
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

                    log.debug(`1013`,`qty-line: ${recordTransac.getLineCount({sublistId: idSublist})}`);

                    if (dataParams.importeND > 0)
                    {
                        let dataAcc = getAccountND(dataParams);
                        log.debug(`1018`,`dataAcc: ${JSON.stringify(dataAcc)}`);
    
                        if (dataAcc.length > 0)
                        {
                            if (!isEmpty(dataAcc[0]))
                            {
                                //DEBITO
                                recordTransac.selectNewLine({
                                    sublistId: idSublist
                                });
                                recordTransac.setCurrentSublistValue({
                                    sublistId: idSublist,
                                    fieldId: `account`,
                                    value: dataAcc[0]
                                });
                                recordTransac.setCurrentSublistValue({
                                    sublistId: idSublist,
                                    fieldId: `debit`,
                                    value: dataParams.importeND,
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
                                    fieldId: `custcol_ptly_letra_pp_linea_nd`,
                                    value: true,
                                    ignoreFieldChange: false
                                });
                                recordTransac.commitLine({
                                    sublistId: idSublist
                                });

                                log.debug(`1055`,`qty-line: ${recordTransac.getLineCount({sublistId: idSublist})}`);
                            }
                        }
                        else
                        {
                            responseObj.error = true;
                            responseObj.mensaje = `No se generó transacción dado que no se encontró información de la cuenta contable a especificar para la linea correspondiente a importe de nota de debito - Refinanciacion Detalle ID: ${dataParams.idRefinDet}`;
                        }
                    }

                        //CREDITO
                        recordTransac.selectNewLine({
                            sublistId: idSublist
                        });
                        recordTransac.setCurrentSublistValue({
                            sublistId: idSublist,
                            fieldId: `account`,
                            value: dataParams.ccPpal
                        });

                        let montoLinea = 0.00;
                        if (dataParams.importeND > 0)
                            montoLinea = parseFloat(dataParams.montoLetra,10) + parseFloat(dataParams.importeND,10);
                        else
                            montoLinea = parseFloat(dataParams.montoLetra,10);

                        recordTransac.setCurrentSublistValue({
                            sublistId: idSublist,
                            fieldId: `credit`,
                            value: montoLinea,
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

                        log.debug(`1097`,`qty-line: ${recordTransac.getLineCount({sublistId: idSublist})}`);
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
                            log.debug(`1136`,`qty-line: ${recordTransac.getLineCount({sublistId: idSublist})}`);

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
                            log.debug(`1168`,`qty-line: ${recordTransac.getLineCount({sublistId: idSublist})}`);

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
                        log.debug(`1189`,`dataFacturas: ${JSON.stringify(dataFacturas)}`);
                        let dataFacturasSum = getFacturasLetrasSum(dataParams.letraOrig);
                        log.debug(`1191`,`dataFacturasSum: ${JSON.stringify(dataFacturasSum)}`);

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
                                log.debug(`1213`,`idRefinDet: ${dataParams.idRefinDet} - dataFacturas[i].montoOriginal; ${dataFacturas[i].montoOriginal} - dataFacturasSum[0].montoOriginalSum: ${dataFacturasSum[0].montoOriginalSum} - dataParams.montoLetra: ${dataParams.montoLetra} - dataParams.montoRet: ${dataParams.montoRet} - coeficiente: ${coeficiente} - amountPayment: ${amountPayment}`);
                                //MONTO CANJE
                                recordTransac.setCurrentSublistValue({
                                    sublistId: idSublistFacturas,
                                    fieldId: `custrecord_ptly_letra_pp_bill_relac_mp`,
                                    value: amountPayment
                                });
                    
                                let amountPaymentRet = parseFloat(dataParams.montoRet,10) * parseFloat(coeficiente,10);
                                log.debug(`1222`,`idRefinDet: ${dataParams.idRefinDet} - amountPaymentRet: ${amountPaymentRet}`);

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
                            value: false
                        });

                        recordTransac.setValue({
                            fieldId: `custbody_ptly_letra_pp_gen_refin`,
                            value: true
                        });
                        
                        let id = recordTransac.save();
                        log.debug(`1248`,`LETRA ID: ${id}`);

                        responseObj.idRec = id; 
                    
                }
                else
                {
                    responseObj.error = true;
                    responseObj.mensaje = `No se generó transacción dado que no se encontró importe a especificar en lineas de de debito / credito - Renovacion ID: ${data.idRefin} - Refinanciacion Detalle ID: ${data.idRefinDet} - Detalles: ${JSON.stringify(e.message)}`;
                }
            }
            else
            {
                responseObj.error = true;
                responseObj.mensaje = `Error al realizar copy de la transacción - Registro "Letra - Renovación / Refinanciación Det" ID: ${dataParams.idRefinDet}`;
            }
        }
        catch(e)
        {
            responseObj.error = true;
            responseObj.mensaje = `Excepcion inesperada al crear transacción de Letras Por Pagar, Registro "Letra - Renovación / Refinanciación Det" ID: ${dataParams.idRefinDet} - Detalles: ${JSON.stringify(e.message)}`;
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

    let getAccountND = (params) => {

        let data = [];
        log.debug(`1325`, `params: ${JSON.stringify(params)}`);
        let idND = params.idsND.split(",");

        if (!isEmpty(idND))
        {
            if (idND.length > 0)
            {
                let accountObj = search.lookupFields({
                    type: `vendorbill`,
                    id: idND[0],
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

    
    let loadND = (arrayND) => {
        
        log.debug(`1356`,`arrayND: ${JSON.stringify(arrayND)}`);

        let arrayLetras = [];

        try
        {
            let idSaveSearch = `customsearch_ptly_letras_pp_nd`;

            let saveSearch = search.load({
                id: idSaveSearch
            });

            let filtroID = search.createFilter({
                name: `internalid`,
                operator: search.Operator.ANYOF,
                values: arrayND.toString().split(`,`)
            });
            saveSearch.filters.push(filtroID);
    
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
                let insertPrev = false;
                let arraIdsAuxND = [];
                let objND = {};
                objND.idND = completeResultSet[i].getValue({name: resultSearch.columns[0]});
                objND.amount = completeResultSet[i].getValue({name: resultSearch.columns[17]});
                objND.idLetra = completeResultSet[i].getValue({name: resultSearch.columns[18]});
                objND.tranid = completeResultSet[i].getValue({name: resultSearch.columns[15]});

                if (!isEmpty(objND.tranid))
                {
                    let arraIds = objND.tranid.toString().split(`,`);
                    arraIdsAuxND = arraIds.filter((item,index) => {
                        return arraIds.indexOf(item) === index;
                    });
                    objND.tranid = arraIdsAuxND.toString();
                }

                if (!isEmpty(objND.idLetra))
                {
                    let arraIds = objND.idLetra.toString().split(`,`);
                    let arraIdsAux = arraIds.filter((item,index) => {
                        return arraIds.indexOf(item) === index;
                    });

                    if (arraIdsAux.length > 1)
                    {
                        for (let k=0; k < arraIdsAux.length; k++)
                        {
                            let objND = {};
                            objND.idND = completeResultSet[i].getValue({name: resultSearch.columns[0]});
                            objND.amount = completeResultSet[i].getValue({name: resultSearch.columns[17]});
                            objND.idLetra = arraIdsAux[k];

                            if (arraIdsAuxND.length > 1)
                                objND.tranid = arraIdsAuxND[k];
                            else
                                objND.tranid = arraIdsAuxND.toString();

                            arrayLetras.push(objND);
                            insertPrev = true;
                        }
                    }
                    else
                    {
                        objND.idLetra = arraIdsAux.toString();
                    }
                }

                if (!insertPrev)
                    arrayLetras.push(objND);
            }
            return arrayLetras;
        }
        catch(e)
        {
            log.error(`1454.`,`Excepcion en function loadND - Detalles: ${JSON.stringify(e)}`);
            return arrayND;
        }
    }

     return {
         getInputData: getInputData,
         map: map,
         reduce: reduce,
         summarize: summarize
     }
 });