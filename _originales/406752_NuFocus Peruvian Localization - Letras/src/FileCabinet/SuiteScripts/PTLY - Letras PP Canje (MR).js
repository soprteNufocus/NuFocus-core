/**
 *@NApiVersion 2.1
 *@NScriptType MapReduceScript
 *@NModuleScope Public
 */
 define([`N/record`, `N/search`, `N/runtime`, `N/format`],

 function (record, search, runtime, format) {
 
     let getInputData = () => {
         
         const proceso = `PTLY - Letras PP Canje (MR)`;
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
 
         const proceso = `PTLY - Letras PP Canje - Map`;
 
         log.debug(proceso, `Map - INICIO`);
 
         try
         {
             let result = JSON.parse(context.value);
             log.debug(proceso, `Map - Datos a procesar: `+JSON.stringify(result));
 
             if (!isEmpty(result))
             {
                let key = `${result.idCanje}.${result.idCanjeDet}`;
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
 
         const proceso = `PTLY - Letras PP Canje - Reduce`;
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
                        let resultCreate = crearLetra(data);
                        log.debug(proceso, `91.  resultCreate: ${JSON.stringify(resultCreate)}`);

                        let resultPayment = createPayment(data, resultCreate.idRec);
                        log.debug(proceso, `94.  resultPayment: ${JSON.stringify(resultPayment)}`);
        
                        if (!resultCreate.error)
                        {
                            let resultUpd = updCanjeDet(data, resultCreate.idRec, false, ``);
                            log.debug(proceso, `99.  resultUpd: ${JSON.stringify(resultUpd)}`);

                            if (!resultUpd.error)
                            {
                                let obj = {};
                                obj.idCanje = data.idCanje;
                                obj.idCanjeDet = data.idCanjeDet;
                                obj.idLetraTransac = resultCreate.idRec;
                                respuesta.data = obj;
                                context.write(context.key, JSON.stringify(obj));

                                let dataLetraGen = getLetrasGeneradas(data.idCanje);
                                log.debug(proceso, `111.  dataLetraGen: ${JSON.stringify(dataLetraGen)} - data.cantidadLetras: ${data.cantidadLetras}`);

                                if (dataLetraGen.length > 0)
                                {
                                    if (dataLetraGen[0].cantLetrasGen == data.cantidadLetras)
                                    {
                                        let resultUpdLetra = updCanje(data, false, ``);
                                        log.debug(proceso, `118.  resultUpdLetra: ${JSON.stringify(resultUpdLetra)}`);
                                    }
                                }
                            }
                            else
                            {
                                log.error(proceso, `124. Error al actualizar registro Canje Detalle ID: ${data.idCanjeDet} - Canje ID: ${data.idCanje} - Detalles: ${resultUpd.mensaje}`);
                            }
                        }
                        else
                        {
                            let mensaje = `Error al crear transaccion de Letra para Canje ID: ${data.idCanje} - Canje Detalle ID: ${data.idCanjeDet} - Detalles: ${resultCreate.mensaje}`;
                            let resultUpd = updCanjeDet(data, ``, true, mensaje);
                            log.debug(proceso, `131.  resultUpd: `+JSON.stringify(resultUpd));

                            if (!resultUpd.error)
                            {
                                let resultUpdLetra = updCanje(data, true, `Error al generar transacciones de letras, por favor verifique el error por cada registro de detalle.`);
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
 
         const proceso = `PTLY - Letras PP Canje - Summarize`;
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
                     log.debug(proceso,`182. Canje ID: ${dataProcesar[i].idCanje} -  Canje Detalle ID: ${dataProcesar[i].idCanjeDet} - Transaccion generada: ${dataProcesar[i].idLetraTransac}, procesado correctamente.`);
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
        let ssTransactions = search.load({
            id: `customsearch_ptly_letra_pp_canje_detalle`
        });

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
            objeto.idCanjeDet = completeResultSet[j].getValue(resultSearch.columns[0]);
            objeto.idCanje = completeResultSet[j].getValue(resultSearch.columns[1]);
            objeto.idCanjeEstado = completeResultSet[j].getValue(resultSearch.columns[2]);
            objeto.idMoneda = completeResultSet[j].getValue(resultSearch.columns[3]);
            objeto.idProveedor = completeResultSet[j].getValue(resultSearch.columns[4]);
            objeto.fecha = completeResultSet[j].getValue(resultSearch.columns[8]);
            objeto.fechaVen = completeResultSet[j].getValue(resultSearch.columns[9]);
            objeto.montoTotal = completeResultSet[j].getValue(resultSearch.columns[12]);
            objeto.monto = completeResultSet[j].getValue(resultSearch.columns[13]);
            objeto.montoRet = completeResultSet[j].getValue(resultSearch.columns[14]);
            objeto.idCC = completeResultSet[j].getValue(resultSearch.columns[16]);
            objeto.idSubsidiaria = completeResultSet[j].getValue(resultSearch.columns[17]);
            objeto.prefijo = completeResultSet[j].getValue(resultSearch.columns[18]);
            objeto.serie = completeResultSet[j].getValue(resultSearch.columns[10]);
            objeto.numero = completeResultSet[j].getValue(resultSearch.columns[11]);
            objeto.cantidadLetras = completeResultSet[j].getValue(resultSearch.columns[19]);
            objeto.nroDocumento = completeResultSet[j].getValue(resultSearch.columns[20]);
            objeto.cuenta = completeResultSet[j].getValue(resultSearch.columns[16]);
            objeto.facturas = completeResultSet[j].getValue(resultSearch.columns[5]);
            data.push(objeto);
        }

        return data;
    }

    let getLetrasGeneradas= (idCanje) => {
 
        let data = [];
        let ssTransactions = search.load({
            id: `customsearch_ptly_letra_pp_canje_detal_2`
        });

        let filtroCanje = search.createFilter({
            name: `custrecord_ptly_letra_pp_canje_d_letraid`,
            operator: search.Operator.IS,
            values: idCanje
        });
        ssTransactions.filters.push(filtroCanje);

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

    let getFacturasLetras= (idCanje, idCanjeDet) => {
 
        let data = [];
        let ssTransactions = search.load({
            id: `customsearch_ptly_letra_pp_canje_bills`
        });

        let filtroCanje = search.createFilter({
            name: `custrecord_ptly_letra_pp_canje_vb_let_id`,
            operator: search.Operator.IS,
            values: idCanje
        });
        ssTransactions.filters.push(filtroCanje);

        let filtroCanjeDet = search.createFilter({
            name: `custrecord_ptly_letra_pp_canje_vb_can_de`,
            operator: search.Operator.IS,
            values: idCanjeDet
        });
        ssTransactions.filters.push(filtroCanjeDet);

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
            objeto.idCanjeDet = completeResultSet[j].getValue(resultSearch.columns[9]);
            objeto.idFactura = completeResultSet[j].getValue(resultSearch.columns[2]);
            objeto.montoCanje = completeResultSet[j].getValue(resultSearch.columns[6]);
            objeto.montoRetencion = completeResultSet[j].getValue(resultSearch.columns[7]);
            objeto.orden = completeResultSet[j].getValue(resultSearch.columns[8]);
            data.push(objeto);
        }

        return data;
    }

    let crearLetra = (data) => {

        let responseObj = { error: false, mensaje: ``, idRec: null };

        try
        {
            let params = getParams();

            log.debug(`363`,`params: ${JSON.stringify(params)}`);

            if (!isEmpty(params) && !params.error)
            {
                const idSublist = `line`;

                const recordTransac = record.create({
                    type: `customtransaction_ns_letraxp`,
                    isDynamic: true,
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
                
                //PROVEEDOR
                recordTransac.setValue({
                    fieldId: `custbody_ns_lt_cr_prov`,
                    value: data.idProveedor
                });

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

                //FECHA VENCIMIENTO
                recordTransac.setValue({
                    fieldId: `custbody_ns_lt_fech_venc`,
                    value: format.parse({value: data.fechaVen, type: format.Type.DATE})
                });

                //TIPO DOCUMENTO
                recordTransac.setValue({
                    fieldId: `custbody_ns_lt_tip_doc`,
                    value: params.idTipoDcto
                });

                //SERIE
                recordTransac.setValue({
                    fieldId: `custbody_ns_lt_serie_doc`,
                    value: data.serie
                });

                //NUMERO
                recordTransac.setValue({
                    fieldId: `custbody_ns_lt_num_doc`,
                    value: data.numero
                });

                //NUMERO LETRA
                let tranid = `${data.nroDocumento} ${data.prefijo} ${data.serie}-${data.numero}`;
                recordTransac.setValue({
                    fieldId: `tranid`,
                    value: tranid
                });

                //ID CANJE
                recordTransac.setValue({
                    fieldId: `custbody_ptly_letra_pp_canje_rt`,
                    value: data.idCanje
                });

                let dataConfig = getItemConfigEstado(data.idMoneda, params.idEstadoTrans);
                log.debug(`443`,`dataConfig: ${JSON.stringify(dataConfig)} - tranid: ${tranid}`);

                let entityRelaciona = getEntity(data.idProveedor);

                log.debug(`447`,`entityRelaciona: ${entityRelaciona}`);

                if (dataConfig.length > 0)
                {
                    const configObj = dataConfig[0];
                    log.debug(`452`,`configObj: ${JSON.stringify(configObj)}`);

                    let account = null;

                    if (entityRelaciona == 'T' || entityRelaciona == true)
                        account = configObj.ccr
                    else
                        account = configObj.cc

                    if (!isEmpty(data.montoTotal) && data.montoTotal > 0.00)
                    {
                        recordTransac.selectNewLine({
                            sublistId: idSublist
                        });

                        recordTransac.setCurrentSublistValue({
                            sublistId: idSublist,
                            fieldId: `account`,
                            value: data.idCC
                        });
            
                        recordTransac.setCurrentSublistValue({
                            sublistId: idSublist,
                            fieldId: `debit`,
                            value: data.montoTotal,
                            ignoreFieldChange: false
                        });

                        recordTransac.setCurrentSublistValue({
                            sublistId: idSublist,
                            fieldId: `entity`,
                            value: data.idProveedor,
                            ignoreFieldChange: false
                        });
            
                        recordTransac.commitLine({
                            sublistId: idSublist
                        });
                        log.debug(`490`,`qty-line: ${recordTransac.getLineCount({sublistId: idSublist})}`);

                        if (!isEmpty(data.monto) && data.monto > 0.00)
                        {
                            recordTransac.selectNewLine({
                                sublistId: idSublist
                            });
    
                            recordTransac.setCurrentSublistValue({
                                sublistId: idSublist,
                                fieldId: `account`,
                                value: account
                            });
                
                            recordTransac.setCurrentSublistValue({
                                sublistId: idSublist,
                                fieldId: `credit`,
                                value: data.monto,
                                ignoreFieldChange: false
                            });

                            recordTransac.setCurrentSublistValue({
                                sublistId: idSublist,
                                fieldId: `entity`,
                                value: data.idProveedor,
                                ignoreFieldChange: false
                            });

                            recordTransac.commitLine({
                                sublistId: idSublist
                            });

                            recordTransac.setValue({
                                fieldId: `custbody_ptly_letra_pp_ccp`,
                                value: account
                            });

                            log.debug(`527`,`qty-line: ${recordTransac.getLineCount({sublistId: idSublist})}`);

                            //RETENCION EN CASO DE APLICAR
                            if (!isEmpty(data.montoRet) && data.montoRet > 0.00)
                            {
                                recordTransac.selectNewLine({
                                    sublistId: idSublist
                                });
        
                                recordTransac.setCurrentSublistValue({
                                    sublistId: idSublist,
                                    fieldId: `account`,
                                    value: configObj.ccRet
                                });
                    
                                recordTransac.setCurrentSublistValue({
                                    sublistId: idSublist,
                                    fieldId: `credit`,
                                    value: data.montoRet,
                                    ignoreFieldChange: false
                                });

                                recordTransac.setCurrentSublistValue({
                                    sublistId: idSublist,
                                    fieldId: `entity`,
                                    value: data.idProveedor,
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

                                recordTransac.setValue({
                                    fieldId: `custbody_ns_lt_retencion`,
                                    value: true
                                });

                                recordTransac.setValue({
                                    fieldId: `custbody_ptly_letra_pp_ir`,
                                    value: data.montoRet
                                });

                                recordTransac.setValue({
                                    fieldId: `custbody_ptly_letra_pp_ccpr`,
                                    value: configObj.ccRet
                                });
                                log.debug(`574`,`qty-line: ${recordTransac.getLineCount({sublistId: idSublist})}`);
                            }
                            
                            let dataFacturas = getFacturasLetras(data.idCanje, data.idCanjeDet);
                            log.debug(`578`,`dataFacturas: ${JSON.stringify(dataFacturas)}`);

                            if (dataFacturas.length > 0)
                            {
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
                                    
                                    //MONTO CANJE
                                    recordTransac.setCurrentSublistValue({
                                        sublistId: idSublistFacturas,
                                        fieldId: `custrecord_ptly_letra_pp_bill_relac_mp`,
                                        value: dataFacturas[i].montoCanje
                                    });
                        
                                    //MONTO RETENCION
                                    recordTransac.setCurrentSublistValue({
                                        sublistId: idSublistFacturas,
                                        fieldId: `custrecord_ptly_letra_pp_bill_relac_mr`,
                                        value: dataFacturas[i].montoRetencion,
                                        ignoreFieldChange: false
                                    });
                        
                                    recordTransac.commitLine({
                                        sublistId: idSublistFacturas
                                    });
                                }
                            }

                        }
                        else
                        {
                            responseObj.error = true;
                            responseObj.mensaje = `No se generó transacción dado que no se encontró importe a especificar en linea de credito - Canje ID: ${data.idCanje} - Canje Detalle ID: ${data.idCanjeDet} - Detalles: ${JSON.stringify(e.message)}`;
                        }
                   
                        let id = recordTransac.save();
                        log.debug(`625`,`id: ${id}`);
                        responseObj.idRec = id; 
                    }
                    else
                    {
                        responseObj.error = true;
                        responseObj.mensaje = `No se generó transacción dado que no se encontró importe a especificar en linea de debito - Canje ID: ${data.idCanje} - Canje Detalle ID: ${data.idCanjeDet} - Detalles: ${JSON.stringify(e.message)}`;
                    }
                }
                else
                {
                    responseObj.error = true;
                    responseObj.mensaje = `No se generó transacción dado que no se encontró configuración respectiva de estados y cuentas contables - Canje ID: ${data.idCanje} - Canje Detalle ID: ${data.idCanjeDet} - Detalles: ${JSON.stringify(e.message)}`;
                }
            }
            else
            {
                responseObj.error = true;
                responseObj.mensaje = `Error al cargar los parametros del script para crear transaccion ID Canje: ${data.idCanje}`;                
            }
        }
        catch(e)
        {
            responseObj.error = true;
            responseObj.mensaje = `Excepcion inesperada al crear transacción ID Canje: ${data.idCanje} - Detalles: ${JSON.stringify(e.message)}`;
        }

        return responseObj;			
    }

    let updCanjeDet = (data, idLetraTrans, error, mensaje) => {

        let responseObj = { error: false, mensaje: ``, idRec: null };
        let id = null;

        try
        {
            const recordCanje = record.load({
                type: `customrecord_ptly_letra_pp_canje_d`,
                id: data.idCanjeDet,
                isDynamic: true
            });

            if (!isEmpty(recordCanje))
            {
                if (!error)
                {
                    recordCanje.setValue({
                        fieldId: `custrecord_ptly_letra_pp_canje_d_letra_g`,
                        value: idLetraTrans
                    });
                    
                    recordCanje.setValue({
                        fieldId: `custrecord_ptly_letra_pp_canje_d_proc_de`,
                        value: mensaje
                    });
                }
                else
                {
                    recordCanje.setValue({
                        fieldId: `custrecord_ptly_letra_pp_canje_d_proc_de`,
                        value: mensaje
                    });
                }

                id = recordCanje.save();
            }

            responseObj.idRec = id;
        }
        catch(e)
        {
            responseObj.error = true;
            responseObj.mensaje = `Excepcion inesperada al actualizar Canje Detalle ID: ${data.idCanjeDet} - Detalles: ${JSON.stringify(e.message)}`;
        }

        return responseObj;			
    }

    let updCanje = (data, error, mensaje) => {

        let responseObj = { error: false, mensaje: ``, idRec: null };
        let id = null;

        try
        {
            let actualizar = true;
            let params = getParams();

            if (!isEmpty(params) && !params.error)
            {
                const recordCanje = record.load({
                    type: `customrecord_ptly_letra_pp_canje`,
                    id: data.idCanje,
                    isDynamic: true
                });
    
                if (!isEmpty(recordCanje))
                {
                    if (error)
                    {
                        let estadoActual = recordCanje.getValue({
                            fieldId: `custrecord_ptly_letra_pp_canje_estado`
                        });

                        if (estadoActual == params.estadoError)
                        {
                            actualizar = false;
                        }
                        else
                        {
                            recordCanje.setValue({
                                fieldId: `custrecord_ptly_letra_pp_canje_estado`,
                                value: params.estadoError
                            });
    
                            recordCanje.setValue({
                                fieldId: `custrecord_ptly_letra_pp_canje_detalle`,
                                value: mensaje
                            });
                        }
                    }
                    else
                    {
                        recordCanje.setValue({
                            fieldId: `custrecord_ptly_letra_pp_canje_estado`,
                            value: params.estadoOk
                        });

                        recordCanje.setValue({
                            fieldId: `custrecord_ptly_letra_pp_canje_detalle`,
                            value: ``
                        });
                    }

                    if (actualizar)
                    {
                        id = recordCanje.save();
                    }
                }
    
                responseObj.idRec = id;   
            }
            else
            {
                responseObj.error = true;
                responseObj.mensaje = `Error al cargar los parametros del script para actualizar estado de Letra - ID Canje ${data.idCanje}`;                
            }
        }
        catch(e)
        {
            responseObj.error = true;
            responseObj.mensaje = `Excepcion inesperada al actualizar Canje ID: ${data.idCanje} - Detalles: ${JSON.stringify(e.message)}`;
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
            response.estadoOk = currScript.getParameter('custscript_ptly_letras_pp_canje_mr_1');
            response.estadoError = currScript.getParameter('custscript_ptly_letras_pp_canje_mr_2');
            response.idEstadoTrans = currScript.getParameter('custscript_ptly_letras_pp_canje_mr_3');
            response.idTipoDcto = currScript.getParameter('custscript_ptly_letras_pp_canje_mr_4');
        } catch (e) {
            response.error = true;
            response.mensaje = `Netsuite Error - Excepción: ` + e.message;
        }

        return response;
    }

    let getItemConfigEstado = (idMoneda, idEstado) => {
 
        let data = [];
        let ssTransactions = search.load({
            id: `customsearch_ptly_letra_pp_estados_trans`
        });

        let filtroMoneda = search.createFilter({
            name: `custrecord_ptly_letra_pp_est_trans_moned`,
            operator: search.Operator.IS,
            values: idMoneda
        });
        ssTransactions.filters.push(filtroMoneda);

        let filtroEstado = search.createFilter({
            name: `custrecord_ptly_letra_pp_est_trans_id`,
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
            objeto.idMoneda = completeResultSet[j].getValue(resultSearch.columns[2]);
            objeto.idEstado = completeResultSet[j].getValue(resultSearch.columns[1]);
            objeto.cc = completeResultSet[j].getValue(resultSearch.columns[3]);
            objeto.ccr = completeResultSet[j].getValue(resultSearch.columns[4]);
            objeto.ccRet = completeResultSet[j].getValue(resultSearch.columns[5]);
            data.push(objeto);
        }

        return data;
    }

    let createPayment = (data, idLetra) => {

        let responseObj = { error: false, mensaje: ``, idRec: null };

        try
        {
            const idSublistFacturas = `recmachcustrecord_ptly_letra_pp_bill_relac_l_pp`;
            const idSublistC = `apply`;
            const recordLetra = record.load({
                type: `customtransaction_ns_letraxp`,
                id: idLetra,
                isDynamic: true,
            });

            let arrFacturasDet = [];

            log.debug(`903`,`data: ${JSON.stringify(data)} - idLetra: ${idLetra} - recordLetra: ${JSON.stringify(recordLetra)}`);

            if (!isEmpty(recordLetra))
            {
                let qtyFacturas = recordLetra.getLineCount({ sublistId: idSublistFacturas });
                log.debug(`908`,`qtyFacturas: ${qtyFacturas}`);

                if (qtyFacturas > 0)
                {
                    for (k = 0; k < qtyFacturas; k++)
                    {
                        recordLetra.selectLine({
                            sublistId: idSublistFacturas,
                            line: k
                        });
            
                        let idFactura = recordLetra.getCurrentSublistValue({
                            sublistId: idSublistFacturas,
                            fieldId: 'custrecord_ptly_letra_pp_bill_relac_bill'
                        });

                        let montoPagar = recordLetra.getCurrentSublistValue({
                            sublistId: idSublistFacturas,
                            fieldId: 'custrecord_ptly_letra_pp_bill_relac_mp'
                        });

                        let montoRetencion = recordLetra.getCurrentSublistValue({
                            sublistId: idSublistFacturas,
                            fieldId: 'custrecord_ptly_letra_pp_bill_relac_mr'
                        });

                        let montoTotal = parseFloat(montoPagar,10) + parseFloat(montoRetencion,10);

                        let objeto = { idFactura: idFactura, montoPagar: montoTotal, tipo: `vendorbill` };
                        arrFacturasDet.push(objeto);
                    }
                    log.debug(`939`,`arrFacturasDet: ${JSON.stringify(arrFacturasDet)}`);

                    if (arrFacturasDet.length > 0)
                    {
                        let objeto = { idFactura: idLetra, montoPagar: data.montoTotal, tipo: `` };
                        arrFacturasDet.push(objeto);
                        log.debug(`945`,`arrFacturasDet: ${JSON.stringify(arrFacturasDet)}`);

                        const recordTransac = record.create({
                            type: record.Type.VENDOR_PAYMENT,
                            isDynamic: true,
                        });
            
                        //CUENTA
                        recordTransac.setValue({
                            fieldId: `apacct`,
                            value: data.cuenta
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
                        log.debug(`991`, `countLinesCredit: ${countLinesCredit} - contCoincidencias: ${contCoincidencias}`);
                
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
            
                            let result = arrFacturasDet.filter(element => (element.idFactura == docNumber && isEmpty(element.tipo) && amount < 0) || (element.idFactura == docNumber && element.tipo == `vendorbill` && amount > 0));
            
                            if (result.length > 0)
                            {
                                if (docNumber == result[0].idFactura)
                                {
                                    apply = true;
                                    monto = result[0].montoPagar;

                                    if (result[0].tipo == `vendorbill`)
                                        updMonto = true;

                                        log.debug(`1021`, `apply: ${apply} - monto: ${monto} - updMonto: ${updMonto}`);
                                }
                                else
                                {
                                    if (arrIdLetras.length > 0)
                                    {
                                        result = arrIdLetras.filter(element => element == docNumber);
                
                                        if (docNumber == result[0])
                                            apply = true
                                    }
                                }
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
            
                                log.debug(`1065`, `k: ${k} - docNumber: ${docNumber} marcada`);
                            }
                        }
                        
                        let total = recordTransac.getValue({
                            fieldId: `total`
                        });
            
                        log.debug(`1073`, `total: ${total}`);
            
                        if (total == 0.00 || total == 0)
                        {
                            let id = recordTransac.save();
                            log.debug(`1078`,`Vendor Payment ID: ${id}`);
                            responseObj.idRec = id; 
                        }
                    }
                }
                else
                {
                    responseObj.error = true;
                    responseObj.mensaje = `No se puede crear transacción vendor Payment ID Canje: ${data.idCanje} - Detalles: No se encontro información de facturas relacionadas y montos a aplicar`;
                }
            }
        }
        catch(e)
        {
            responseObj.error = true;
            responseObj.mensaje = `Excepcion inesperada al crear transacción vendor Payment ID Canje: ${data.idCanje} - Detalles: ${JSON.stringify(e.message)}`;
        }

        return responseObj;			
    }

    let getEntity = (idEntity) => {

        let data = false;
        let entityObj = search.lookupFields({
            type: search.Type.ENTITY,
            id: idEntity,
            columns: [`custentity_ptly_empresa_relacionada`]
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