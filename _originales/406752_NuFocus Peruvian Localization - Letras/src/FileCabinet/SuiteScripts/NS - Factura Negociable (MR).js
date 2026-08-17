/**
 *@NApiVersion 2.1
 *@NScriptType MapReduceScript
 *@NModuleScope Public
*/
define([`N/record`, `N/search`, `N/runtime`, `N/format`],

function (record, search, runtime, format) {

    let getInputData = () => {
        
        const proceso = `PTLY - Factura Negociable - GetInputData`;
        let dataProcesar = [];

        log.audit(proceso, `GetInputData - INICIO`);

        try
        {
            let data = getDetails();
            let arrayInternalId = [];
            if(data.length > 0){
                for(let i=0; i<data.length; i++){
                    arrayInternalId.push(data[i].idFactura);
                }
                let dataFactura = getInvoiceDetails(arrayInternalId);
                log.audit(proceso,`21. length: ${dataFactura.length} - dataFactura: ${JSON.stringify(dataFactura)}`);
                
                if (data.length > 0)
                    {
                        for(let i=0; i<data.length; i++){
                        let dataCliente = getCustomerEmpresaRelacionada(data[i].idCliente);
                        if(!isEmpty(dataCliente)){
                            const dataFacturaFilter = dataFactura.filter(element => (element.internalid == data[i].idFactura));
                            if (!isEmpty(dataFacturaFilter)) {
                                data[i].nsDocumentType = dataFacturaFilter[0].custbody_ns_document_type;
                                data[i].nsSerie = dataFacturaFilter[0].custbody_ns_series_cxc;
                                data[i].nsSerieLocation = dataFacturaFilter[0].custbody_ns_serie_cxc_location;
                                data[i].nsNumber = dataFacturaFilter[0].custbody_ns_num_correlativo;
                                data[i].nsFechaVencimientoFn = dataFacturaFilter[0].custbody_ns_fn_fech_venc;
                                data[i].nsEstadoPago = dataFacturaFilter[0].custbody_ns_estado_pago;
                                data[i].accountMain = dataFacturaFilter[0].accountmain;
                                data[i].dueDate = dataFacturaFilter[0].duedate;
                                data[i].empresaRelacionada = dataCliente[0].empresaRelacionada;
                            }
                        }
                    }
    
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
 
    let map = (context) => {

        const proceso = `PTLY - Factura Negociable - Map`;

        log.debug(proceso, `Map - INICIO`);

        try
        {
            let result = JSON.parse(context.value);
            log.debug(proceso, `Map - Datos a procesar: `+JSON.stringify(result));

            if (!isEmpty(result))
            {
            let key = `${result.internalId}.${result.idDetalle}`;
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

        const proceso = `PTLY - Factura Negociable - Reduce`;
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
                    let params = getParams();

                    let resultCreate = crearFacturaNegociable(data, params);
                    log.debug(proceso, `91.  resultCreate: ${JSON.stringify(resultCreate)}`);
                    
                    if (!resultCreate.error)
                        {
                        let resultCreateCustomerPayment= crearCustomerPayment(data, params, resultCreate.idRec);
                        log.debug(proceso, `91.  resultCreateCustomerPayment: ${JSON.stringify(resultCreateCustomerPayment)}`);
                        if(!resultCreateCustomerPayment.error){
                            let resultUpd = updStatusGeneradorDetalle(data, resultCreate.idRec, false, ``);
                            log.debug(proceso, `99.  resultUpd: ${JSON.stringify(resultUpd)}`);
    
                            const recordGenerador = record.load({
                                type: `customrecord_ns_fact_negociable`,
                                id: data.internalId,
                                isDynamic: true
                            });
    
                            if (!resultUpd.error)
                            {
                                let obj = {};
                                obj.idGenerador = data.internalId;
                                obj.idDetalleGenerador = data.idDetalle;
                                obj.idFacturaNegociable = resultCreate.idRec;
                                respuesta.data = obj;
                                context.write(context.key, JSON.stringify(obj));
    
                                let dataFacturaNegGen = getFacturasNegociablesGeneradas(data.internalId);
                                log.debug(proceso, `111.  dataFacturaNegGen: ${JSON.stringify(dataFacturaNegGen)}`); 
    
                                if (dataFacturaNegGen.length > 0)
                                {         
                                    let recLineCount = recordGenerador.getLineCount({
                                        sublistId: `recmachcustrecord_ns_fact_neg_det_factura`
                                    });
    
                                    if (dataFacturaNegGen[0].cantFacturasNegGen == recLineCount)
                                    {
                                        let resultUpdGenerador = updGenerador(data, false, ``, params, recordGenerador);
                                        log.debug(proceso, `118.  resultUpdGenerador: ${JSON.stringify(resultUpdGenerador)}`);
                                    }
                                    else{
                                        log.emergency(proceso, `124. Faltan facturas negociables por generar Generador ID: ${data.internalId}`);
                                    }
                                }
                            }
                            else
                            {
                                log.error(proceso, `124. Error al actualizar registro Generador Detalle ID: ${data.idDetalle} - Canje ID: ${data.internalId} - Detalles: ${resultUpd.mensaje}`);
                            }
                        }
                        else
                        {
                            let mensaje = `Error al crear el Customer Payment de la Factura Negociable ID: ${data.internalId} - Generador Detalle ID: ${data.idDetalle} - Detalles: ${resultCreateCustomerPayment.mensaje}`;
                            let resultUpd = updStatusGeneradorDetalle(data, resultCreate.idRec, true, mensaje);
                            log.debug(proceso, `131.  resultUpd: `+JSON.stringify(resultUpd));
    
                            if (!resultUpd.error)
                            {
                                const recordGenerador = record.load({
                                    type: `customrecord_ns_fact_negociable`,
                                    id: data.internalId,
                                    isDynamic: true
                                });
                                let resultUpdGenerador = updGenerador(data, true, `Error al generar las Facturas Negociables, por favor verifique el error por cada registro de detalle.`, params, recordGenerador);
                                log.debug(proceso, `136.  resultUpdGenerador: ${JSON.stringify(resultUpdGenerador)}`);
                            }
                        }
                    }
                    else
                    {
                        let mensaje = `Error al crear transaccion de Factura Negociable ID: ${data.internalId} - Generador Detalle ID: ${data.idDetalle} - Detalles: ${resultCreate.mensaje}`;
                        let resultUpd = updStatusGeneradorDetalle(data, ``, true, mensaje);
                        log.debug(proceso, `131.  resultUpd: `+JSON.stringify(resultUpd));

                        if (!resultUpd.error)
                        {
                            const recordGenerador = record.load({
                            type: `customrecord_ns_fact_negociable`,
                            id: data.internalId,
                            isDynamic: true
                            });
                            let resultUpdGenerador = updGenerador(data, true, `Error al generar las Facturas Negociables, por favor verifique el error por cada registro de detalle.`, params, recordGenerador);
                            log.debug(proceso, `136.  resultUpdGenerador: ${JSON.stringify(resultUpdGenerador)}`);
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

        const proceso = `PTLY - Factura Negociable - Summarize`;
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
                    log.debug(proceso,`182. Generador Factura Negociables ID: ${dataProcesar[i].idGenerador} -  Generador Detalle ID: ${dataProcesar[i].idDetalleGenerador} - Transaccion generada: ${dataProcesar[i].idFacturaNegociable}, procesado correctamente.`);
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
            response.estadoOk = currScript.getParameter('custscript_ns_factura_negociable_mr_1');
            response.estadoError = currScript.getParameter('custscript_ns_factura_negociable_mr_2');
            response.idEstadoTrans = currScript.getParameter('custscript_ns_factura_negociable_mr_3');
            response.idEstadoPendiente = currScript.getParameter('custscript_ns_factura_negociable_mr_5');
        } catch (e) {
            response.error = true;
            response.mensaje = `Netsuite Error - Excepción: ` + e.message;
        }

        return response;
    }

    let getDetails = () => {
 
        let data = [];
        let ssTransactions = search.load({
            id: `customsearch_ns_fc_negociable_detalle`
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
            objeto.internalId = completeResultSet[j].getValue(resultSearch.columns[0]);
            objeto.idCliente = completeResultSet[j].getValue(resultSearch.columns[1]);
            objeto.idSubsidiaria = completeResultSet[j].getValue(resultSearch.columns[2]);
            objeto.fechaDesde = completeResultSet[j].getValue(resultSearch.columns[3]);
            objeto.fechaHasta = completeResultSet[j].getValue(resultSearch.columns[4]);
            objeto.fechaTransacciones = completeResultSet[j].getValue(resultSearch.columns[5]);
            objeto.idMoneda = completeResultSet[j].getValue(resultSearch.columns[6]);
            objeto.idDetalle = completeResultSet[j].getValue(resultSearch.columns[7]);
            objeto.idFactura = completeResultSet[j].getValue(resultSearch.columns[8]);
            objeto.procentajeRetencion = completeResultSet[j].getValue(resultSearch.columns[9]);
            objeto.montoPendiente = completeResultSet[j].getValue(resultSearch.columns[10]);
            objeto.montoRetencion = completeResultSet[j].getValue(resultSearch.columns[11]);
            objeto.montoDisponible = completeResultSet[j].getValue(resultSearch.columns[12]);
            objeto.bancoRelacionado = completeResultSet[j].getValue(resultSearch.columns[13]);
            data.push(objeto);
        }

        return data;
    }

    let getInvoiceDetails = (arrayInternalId) => {
 
        let data = [];
        let ssTransactions = search.load({
            id: `customsearch_ns_fact_neg_get_inv`
        });
        

        if (!isEmpty(arrayInternalId) && arrayInternalId.length > 0) {
            let internalIdFilter = search.createFilter({
                name: `internalid`,
                operator: search.Operator.ANYOF,
                values: arrayInternalId
            });
            ssTransactions.filters.push(internalIdFilter);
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

        for (let j = 0; j < completeResultSet.length; j++) {
            let obj = {};

            for (let k = 0; k < resultSearch.columns.length; k++) {
                obj[`${resultSearch.columns[k].name}`] = completeResultSet[j].getValue(resultSearch.columns[k]);
            }

            data.push(obj)
        }

        return data;
    }

    let crearFacturaNegociable = (data, params) => {
        const proceso = `PTLY - Factura Negociable - crearFacturaNegociable`;

        let responseObj = { error: false, mensaje: ``, idRec: null };

        try
        {
            log.debug(proceso,`363. params: ${JSON.stringify(params)}`);
            log.debug(proceso,`420. data: ${JSON.stringify(data)}`);

            if (!isEmpty(params) && !params.error)
            {
                const idSublist = `line`;

                const recordTransac = record.create({
                    type: `customtransaction_ns_factura_negociable`,
                    isDynamic: true,
                });

                //SUBSIDIARIA
                recordTransac.setValue({
                    fieldId: `subsidiary`,
                    value: data.idSubsidiaria
                });
                
                //CLIENTE
                recordTransac.setValue({
                    fieldId: `custbody_ns_fn_cr_clien`,
                    value: data.idCliente
                });

                //MONEDA
                recordTransac.setValue({
                    fieldId: `currency`,
                    value: data.idMoneda
                });

                //FECHA
                recordTransac.setValue({
                    fieldId: `trandate`,
                    value: format.parse({value:data.fechaTransacciones, type: format.Type.DATE})
                });

                //FECHA VENCIMIENTO
                recordTransac.setValue({
                    fieldId: `custbody_ns_fn_fech_venc`,
                    value: format.parse({value: data.dueDate, type: format.Type.DATE})
                });

                // TIPO DOCUMENTO
                recordTransac.setValue({
                    fieldId: `custbody_ns_document_type`,
                    value: data.nsDocumentType
                });

                // SERIE
                recordTransac.setValue({
                    fieldId: `custbody_ns_series_cxc`,
                    value: data.nsSerie
                });

                // SERIE LOCATION
                recordTransac.setValue({
                    fieldId: `custbody_ns_serie_cxc_location`,
                    value: data.nsSerieLocation
                });

                // NUMERO
                recordTransac.setValue({
                    fieldId: `custbody_ns_num_correlativo`,
                    value: data.nsNumber
                });

                // ESTADO
                recordTransac.setValue({
                    fieldId: `custbody_ns_estado_pago`,
                    value: params.idEstadoPendiente             
                });

                // BANCO
                recordTransac.setValue({
                    fieldId: `custbody_ns_banco_relacionado`,
                    value: data.bancoRelacionado         
                });

                let serie = recordTransac.getText({
                    fieldId: 'custbody_ns_series_cxc'
                });
                if(isEmpty(serie)){
                    serie = recordTransac.getText({
                        fieldId: 'custbody_ns_serie_cxc_location'
                    });
                }

                //TRANID
                let tranid = `FN ${serie}-${data.nsNumber}`;
                recordTransac.setValue({
                    fieldId: `tranid`,
                    value: tranid
                });

                // RELATED INVOICE
                recordTransac.setValue({
                    fieldId: `custbody_ns_fn_creado_desde`,
                    value: data.idFactura
                });

                let dataConfig = getItemConfigEstado(data.idMoneda, params.idEstadoTrans);
                log.debug(proceso,`430. dataConfig: ${JSON.stringify(dataConfig)} - tranid: ${tranid}`);

                if (dataConfig.length > 0)
                {
                    const configObj = dataConfig[0];
                    let debitAccount = configObj.cc;
                    if(data.empresaRelacionada){
                        debitAccount = configObj.ccr;
                    }
                    if (!isEmpty(data.montoDisponible) && data.montoDisponible > 0.00)
                    {
                        // CREDIT LINE
                        recordTransac.selectNewLine({
                            sublistId: idSublist
                        });

                        recordTransac.setCurrentSublistValue({
                            sublistId: idSublist,
                            fieldId: `account`,
                            value: data.accountMain
                        });
            
                        recordTransac.setCurrentSublistValue({
                            sublistId: idSublist,
                            fieldId: `credit`,
                            value: data.montoDisponible,
                            ignoreFieldChange: false
                        });

                        recordTransac.setCurrentSublistValue({
                            sublistId: idSublist,
                            fieldId: `entity`,
                            value: data.idCliente,
                            ignoreFieldChange: false
                        });
            
                        recordTransac.commitLine({
                            sublistId: idSublist
                        });

                        // DEBIT LINE
                        recordTransac.selectNewLine({
                            sublistId: idSublist
                        });

                        recordTransac.setCurrentSublistValue({
                            sublistId: idSublist,
                            fieldId: `account`,
                            value: debitAccount
                        });
            
                        recordTransac.setCurrentSublistValue({
                            sublistId: idSublist,
                            fieldId: `debit`,
                            value: data.montoDisponible,
                            ignoreFieldChange: false
                        });

                        recordTransac.setCurrentSublistValue({
                            sublistId: idSublist,
                            fieldId: `entity`,
                            value: data.idCliente,
                            ignoreFieldChange: false
                        });
            
                        recordTransac.commitLine({
                            sublistId: idSublist
                        });
                                    
                        //             let dataFacturas = getFacturasLetras(data.idCanje, data.idCanjeDet);
                        //             log.debug(`578`,`dataFacturas: ${JSON.stringify(dataFacturas)}`);

                        //             if (dataFacturas.length > 0)
                        //             {
                        //                 for (let i=0; i < dataFacturas.length; i++)
                        //                 {
                        //                     const idSublistFacturas = `recmachcustrecord_ptly_letra_pp_bill_relac_l_pp`;
                        //                     recordTransac.selectNewLine({
                        //                         sublistId: idSublistFacturas
                        //                     });
                    
                        //                     //FACTURA
                        //                     recordTransac.setCurrentSublistValue({
                        //                         sublistId: idSublistFacturas,
                        //                         fieldId: `custrecord_ptly_letra_pp_bill_relac_bill`,
                        //                         value: dataFacturas[i].idFactura
                        //                     });
                                            
                        //                     //MONTO CANJE
                        //                     recordTransac.setCurrentSublistValue({
                        //                         sublistId: idSublistFacturas,
                        //                         fieldId: `custrecord_ptly_letra_pp_bill_relac_mp`,
                        //                         value: dataFacturas[i].montoCanje
                        //                     });
                                
                        //                     //MONTO RETENCION
                        //                     recordTransac.setCurrentSublistValue({
                        //                         sublistId: idSublistFacturas,
                        //                         fieldId: `custrecord_ptly_letra_pp_bill_relac_mr`,
                        //                         value: dataFacturas[i].montoRetencion,
                        //                         ignoreFieldChange: false
                        //                     });
                                
                        //                     recordTransac.commitLine({
                        //                         sublistId: idSublistFacturas
                        //                     });
                        //                 }
                        //             }

                        //         }
                        //         else
                        //         {
                        //             responseObj.error = true;
                        //             responseObj.mensaje = `No se generó transacción dado que no se encontró importe a especificar en linea de credito - Canje ID: ${data.idCanje} - Canje Detalle ID: ${data.idCanjeDet} - Detalles: ${JSON.stringify(e.message)}`;
                        //         }

                        let id = recordTransac.save();
                        log.debug(proceso,`619. id: ${id}`);
                        responseObj.idRec = id; 
                    }
                    else
                    {
                        responseObj.error = true;
                        responseObj.mensaje = `No se generó transacción dado que no se encontró importe a especificar en linea de debito - Factura Negociable Generador ID: ${data.internalId} - Factura Negociable Generador Detalle ID: ${data.idDetalle} - Detalles: ${JSON.stringify(e.message)}`;
                    }
                }
                else
                {
                    responseObj.error = true;
                    responseObj.mensaje = `No se generó transacción dado que no se encontró configuración respectiva de estados y cuentas contables - Factura Negociable Generador ID: ${data.internalId} - Factura Negociable Generador Detalle ID: ${data.idDetalle} - Detalles: ${JSON.stringify(e.message)}`;
                }
            }
            else
            {
                responseObj.error = true;
                responseObj.mensaje = `Error al cargar los parametros del script para crear transaccion ID Canje: ${data.internalId}`;                
            }
        }
        catch(e)
        {
            responseObj.error = true;
            responseObj.mensaje = `Excepcion inesperada al crear transacción Factura Negociable ID: ${data.internalId} - Detalles: ${JSON.stringify(e.message)}`;
        }

        return responseObj;			
    }

    let crearCustomerPayment = (data, params, idFacturaNegociable) => {
        const proceso = `PTLY - Factura Negociable - crearCustomerPayment`;

        let responseObj = { error: false, mensaje: ``, idRec: null };

        try
        {
            log.debug(proceso,`660. params: ${JSON.stringify(params)}`);

            if (!isEmpty(params) && !params.error)
            {
                const recordTransac = record.create({
                    type: record.Type.CUSTOMER_PAYMENT,
                    isDynamic: true,
                });
                log.debug(proceso,`783. customer: ${data.idCliente} - currency: ${data.idMoneda} - aracct: ${data.accountMain} - subsidiary: ${data.idSubsidiaria} `);

                //CLIENTE
                recordTransac.setValue({
                    fieldId: `customer`,
                    value: data.idCliente
                });

                //SUBSIDIARIA
                recordTransac.setValue({
                    fieldId: `subsidiary`,
                    value: data.idSubsidiaria
                });
                
                //MONEDA
                recordTransac.setValue({
                    fieldId: `currency`,
                    value: data.idMoneda
                });

                //ACCOUNT
                recordTransac.setValue({
                    fieldId: `aracct`,
                    value: data.accountMain
                });

                let creditLineCount = recordTransac.getLineCount({
                    sublistId: `credit`
                });
                log.debug(proceso,`698. creditLineCount: ${JSON.stringify(creditLineCount)}`);
                let lineCredit = 0;

                for(let x = 0; x < creditLineCount; x++){
                    let lineNum = recordTransac.selectLine({
                        sublistId: 'credit',
                        line: x
                    });
                    let internalId = recordTransac.getCurrentSublistValue({
                        sublistId: 'credit',
                        fieldId: 'internalid'
                    });
                    if(internalId == idFacturaNegociable){
                        recordTransac.setCurrentSublistValue({
                            sublistId: 'credit',
                            fieldId: 'apply',
                            value: true,
                            ignoreFieldChange: false
                        });

                        lineCredit = recordTransac.getCurrentSublistValue({
                            sublistId: 'credit',
                            fieldId: 'amount'
                        });

                        recordTransac.commitLine({
                            sublistId: 'credit'
                        });

                        break;           
                    }
                }

                let invoicesLineCount = recordTransac.getLineCount({
                    sublistId: `apply`
                });
                log.debug(proceso,`740. lineCredit: ${lineCredit} - invoicesLineCount: ${JSON.stringify(invoicesLineCount)}`);

                for(let x = 0; x < invoicesLineCount; x++){
                    let lineNum = recordTransac.selectLine({
                        sublistId: 'apply',
                        line: x
                    });
                    let internalId = recordTransac.getCurrentSublistValue({
                        sublistId: 'apply',
                        fieldId: 'internalid'
                    });

                    // log.debug(proceso,`363. internalId: ${JSON.stringify(internalId)}`);
                    if(internalId == data.idFactura){
                        // log.debug(proceso,`363. Se encontro factura igual internalId: ${JSON.stringify(internalId)}`);

                        // let field = recordTransac.getSublistFields({
                        //     sublistId: 'apply'
                        // });

                        // log.debug(proceso,`363. fields: ${JSON.stringify(field)}`);

                        recordTransac.setCurrentSublistValue({
                            sublistId: 'apply',
                            fieldId: 'apply',
                            value: true,
                            ignoreFieldChange: false
                        });

                        let amount = recordTransac.getCurrentSublistValue({
                            sublistId: 'apply',
                            fieldId: 'amount'
                        });

                        log.debug(proceso,`780. lineCredit: ${lineCredit} - amount: ${amount}`);

                        // Agregamos estos ifs para tener en cuenta casos con cuotas
                        if(lineCredit >= amount){
                            recordTransac.setCurrentSublistValue({
                                sublistId: 'apply',
                                fieldId: 'amount', 
                                value: amount,
                                ignoreFieldChange: false
                            });
                            recordTransac.commitLine({
                                sublistId: 'apply'
                            });       
                            lineCredit -= amount;
                        }
                        else{
                            recordTransac.setCurrentSublistValue({
                                sublistId: 'apply',
                                fieldId: 'amount', 
                                value: lineCredit,
                                ignoreFieldChange: false
                            });
                            recordTransac.commitLine({
                                sublistId: 'apply'
                            });       
                            break;
                        }
                    }
                }
                
                let customer = recordTransac.getValue({
                    fieldId: `customer`
                });
                let currency = recordTransac.getValue({
                    fieldId: `currency`
                });
                let aracct = recordTransac.getValue({
                    fieldId: `aracct`
                });
                let subsidiary = recordTransac.getValue({
                    fieldId: `subsidiary`
                });
                let payment = recordTransac.getValue({
                    fieldId: `payment`
                });

                log.debug(proceso,`783. customer: ${customer} - currency: ${currency} - aracct: ${aracct} - subsidiary: ${subsidiary} - payment: ${payment}`);
                let id = recordTransac.save();
                log.debug(proceso,`783. id: ${id}`);
                responseObj.idRec = id; 
            }
            else
            {
                responseObj.error = true;
                responseObj.mensaje = `Error al cargar los parametros del script para crear transaccion ID Canje: ${data.internalId}`;                
            }
        }
        catch(e)
        {
            responseObj.error = true;
            responseObj.mensaje = `Excepcion inesperada al crear transacción Factura Negociable ID: ${data.internalId} - Detalles: ${JSON.stringify(e.message)}`;
        }

        return responseObj;			
    }

    let updStatusGeneradorDetalle = (data, idFacturaNegociable, error, mensaje) => {

        let responseObj = { error: false, mensaje: ``, idDet: null};
        let idDet = null;
        const proceso = "updStatusGeneradorDetalle ";
        try
        {
            const recordGeneradorDetalle = record.load({
                type: `customrecord_ns_fact_neg_det`,
                id: data.idDetalle,
                isDynamic: true
            });

            if (!isEmpty(recordGeneradorDetalle))
            {
                if (!error)
                {
                    recordGeneradorDetalle.setValue({
                        fieldId: `custrecord_ns_fact_neg_det_new_fn`,
                        value: idFacturaNegociable
                    });

                    recordGeneradorDetalle.setValue({
                        fieldId: `custrecord_ns_fact_neg_det_det_proceso`,
                        value: ''
                    });
                }
                else
                {
                    recordGeneradorDetalle.setValue({
                        fieldId: `custrecord_ns_fact_neg_det_new_fn`,
                        value: idFacturaNegociable
                    });

                    recordGeneradorDetalle.setValue({
                        fieldId: `custrecord_ns_fact_neg_det_det_proceso`,
                        value: mensaje
                    });
                }

                idDet = recordGeneradorDetalle.save();
            }

            responseObj.idDet = idDet;
        }
        catch(e)
        {
            responseObj.error = true;
            responseObj.mensaje = `Excepcion inesperada al actualizar Generador Detalle ID: ${data.idDetalle} - Detalles: ${JSON.stringify(e.message)}`;
        }

        return responseObj;			
    }

    let getFacturasNegociablesGeneradas= (idGenerador) => {
 
        let data = [];
        let ssTransactions = search.load({
            id: `customsearch_ns_gen_fc_neg_detalle_count`
        });

        let filtroGenerador = search.createFilter({
            name: `custrecord_ns_fact_neg_det_factura`,
            operator: search.Operator.IS,
            values: idGenerador
        });
        ssTransactions.filters.push(filtroGenerador);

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
            objeto.cantFacturasNegGen = completeResultSet[j].getValue(resultSearch.columns[0]);
            data.push(objeto);
        }

        return data;
    }

    let updGenerador = (data, error, mensaje, params, recordGenerador) => {

        let responseObj = { error: false, mensaje: ``, idRec: null };
        let id = null;

        try
        {
            let actualizar = true;

            if (!isEmpty(params) && !params.error)
            {
                if (!isEmpty(recordGenerador))
                {
                    if (error)
                    {
                        let estadoActual = recordGenerador.getValue({
                            fieldId: `custrecord_ns_fact_negociable_status`
                        });

                        if (estadoActual == params.estadoError)
                        {
                            actualizar = false;
                        }
                        else
                        {
                            recordGenerador.setValue({
                                fieldId: `custrecord_ns_fact_negociable_status`,
                                value: params.estadoError
                            });

                            recordGenerador.setValue({
                                fieldId: `custrecord_ns_fact_neg_detalle_error`,
                                value: mensaje
                            });
                        }
                    }
                    else
                    {
                        recordGenerador.setValue({
                            fieldId: `custrecord_ns_fact_negociable_status`,
                            value: params.estadoOk
                        });

                        recordGenerador.setValue({
                            fieldId: `custrecord_ns_fact_neg_detalle_error`,
                            value: ``
                        });
                    }

                    if (actualizar)
                    {
                        id = recordGenerador.save();
                    }
                }
    
                responseObj.idRec = id;   
            }
            else
            {
                responseObj.error = true;
                responseObj.mensaje = `Error al cargar los parametros del script para actualizar estado de Letra - ID Generador ${data.internalId}`;                
            }
        }
        catch(e)
        {
            responseObj.error = true;
            responseObj.mensaje = `Excepcion inesperada al actualizar Generador ID: ${data.internalId} - Detalles: ${JSON.stringify(e.message)}`;
        }

        return responseObj;			
    }

    let getItemConfigEstado = (idMoneda, idEstado) => {
 
        let data = [];
        let ssTransactions = search.load({
            id: `customsearch_ns_fc_neg_est_transaccion`
        });

        let filtroMoneda = search.createFilter({
            name: `custrecord_ns_fc_neg_est_trans_moneda`,
            operator: search.Operator.IS,
            values: idMoneda
        });
        ssTransactions.filters.push(filtroMoneda);

        let filtroEstado = search.createFilter({
            name: `custrecord_ns_fc_neg_est_trans_id`,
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
            objeto.idEstado = completeResultSet[j].getValue(resultSearch.columns[1]);
            objeto.idMoneda = completeResultSet[j].getValue(resultSearch.columns[2]);
            objeto.cc = completeResultSet[j].getValue(resultSearch.columns[3]);
            objeto.ccr = completeResultSet[j].getValue(resultSearch.columns[4]);
            // objeto.ccRet = completeResultSet[j].getValue(resultSearch.columns[5]);
            data.push(objeto);
        }

        return data;
    }

    let getCustomerEmpresaRelacionada = (idCliente) => {
 
        let data = [];
        let ssTransactions = search.load({
            id: `customsearch_ns_fn_cliente_empresa_rel_s`
        });

        if (!isEmpty(idCliente)) {
            let idClienteFilter = search.createFilter({
                name: `internalid`,
                operator: search.Operator.IS,
                values: idCliente
            });
            ssTransactions.filters.push(idClienteFilter);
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
            objeto.empresaRelacionada = completeResultSet[j].getValue(resultSearch.columns[2]);
            // objeto.ccRet = completeResultSet[j].getValue(resultSearch.columns[5]);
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