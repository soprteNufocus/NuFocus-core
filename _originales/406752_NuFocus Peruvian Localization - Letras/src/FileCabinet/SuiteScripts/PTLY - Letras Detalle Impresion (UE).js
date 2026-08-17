/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 * @NModuleScope SameAccount
 */
define([`N/search`, `N/ui/serverWidget`, `N/record`, `N/config`, `N/search`, `N/format`],

function(search, serverWidget, record, config, search, format) {
   
    const nameProcess = `PTLY - Letras Detalle Impresion (UE)`;

    /**
     * Function definition to be triggered before record is loaded.
     *
     * @param {Object} scriptContext
     * @param {Record} scriptContext.newRecord - New record
     * @param {string} scriptContext.type - Trigger type
     * @param {Form} scriptContext.form - Current form
     * @Since 2015.2
     */
    function beforeLoad(scriptContext) {
        const nameProcess = `PTLY - Letras Detalle Impresion (UE) - beforeLoad`;
        log.debug(nameProcess,`scriptContext.type: ${scriptContext.type}`);
        try
        {
            //if (scriptContext.type != `create` && scriptContext.type != `edit`)
            //{
                let dataCompany = false;
                let companyData = {};
                const recId = scriptContext.newRecord.id;
                const rec = scriptContext.newRecord;
                const form = scriptContext.form;
                const subsidiary = rec.getValue({
                    fieldId: `custrecord_ptly_letra_subsidiaria`
                });
                const customer = rec.getText({
                    fieldId: `custrecord_ptly_letra_cliente`
                });
                const montoTotal = rec.getText({
                    fieldId: `custrecord_ptly_letra_imp_total_fact`
                });
                const tipoCambio = rec.getText({
                    fieldId: `custrecord_ptly_letra_tc`
                });

                if (!isEmpty(recId))
                {
                    log.debug(nameProcess,`48. recId: ${recId} - montoTotal: ${montoTotal} - tipoCambio: ${tipoCambio}`);
                    let arrayDocumentosCanjeados = getDocumentosCanjeados(recId);
                    log.debug(nameProcess,`50. recId: ${recId} - arrayDocumentosCanjeados: ${JSON.stringify(arrayDocumentosCanjeados)}`);

                    let documentosCanjeadosField = form.addField({
                        id: `custpage_doccanjeados`,
                        type: serverWidget.FieldType.LONGTEXT,
                        label: `custpage_doccanjeados`
                    });

                    if (arrayDocumentosCanjeados.length)
                    {
                        documentosCanjeadosField.defaultValue = JSON.stringify(arrayDocumentosCanjeados);

                        let custpage_doccanjeados = form.getField({
                            id : `custpage_doccanjeados`
                        });
                        log.debug(nameProcess,`65. recId: ${recId} - custpage_doccanjeados: ${custpage_doccanjeados.defaultValue}`);
                    }

                    let arrayLetrasGeneradas = getLetrasGeneradas(recId);
                    log.debug(nameProcess,`69. recId: ${recId} - arrayLetrasGeneradas: ${JSON.stringify(arrayLetrasGeneradas)}`);

                    let letrasGeneradasField = form.addField({
                        id: `custpage_letrasgeneradas`,
                        type: serverWidget.FieldType.LONGTEXT,
                        label: `custpage_letrasgeneradas`
                    });
                    if (arrayLetrasGeneradas.length > 0)
                    {
                        letrasGeneradasField.defaultValue = JSON.stringify(arrayLetrasGeneradas);
                    }

                    //SI EL CAMPO SUBSIDIARIA TIENE VALOR VALIDO
                    if (!isEmpty(subsidiary) && subsidiary > 0)
                    {
                        let recSubsidiary =  record.load({
                            type: `subsidiary`,
                            id: subsidiary
                        });

                        log.debug(nameProcess, `89 - recSubsidiary: ${JSON.stringify(recSubsidiary)}`);

                        if (!isEmpty(recSubsidiary))
                        {       
                            dataCompany = true;

                            companyData.legalname = recSubsidiary.getValue({
                                fieldId: `legalname`
                            });

                            companyData.federalidnumber = recSubsidiary.getValue({
                                fieldId: `federalidnumber`
                            });

                            companyData.idImg = recSubsidiary.getValue({
                                fieldId: `logo`
                            });

                            let mainaddressSubrecord = recSubsidiary.getSubrecord({
                                fieldId: `mainaddress`
                            });
                            log.debug(nameProcess, `110 - mainaddressSubrecord: ${JSON.stringify(mainaddressSubrecord)}`);

                            if (!isEmpty(mainaddressSubrecord))
                            {
                                companyData.shipstate = mainaddressSubrecord.getValue({
                                    fieldId: `state`
                                });

                                companyData.addressee = mainaddressSubrecord.getValue({
                                    fieldId: `addressee`
                                });

                                companyData.addr1 = mainaddressSubrecord.getValue({
                                    fieldId: `addr1`
                                });

                                companyData.addr2 = mainaddressSubrecord.getValue({
                                    fieldId: `addr2`
                                });

                                companyData.addr3 = mainaddressSubrecord.getValue({
                                    fieldId: `addr3`
                                });

                                companyData.city = mainaddressSubrecord.getValue({
                                    fieldId: `city`
                                });
                            }
                        }
                        else
                        {
                            let message = `Error al cargar registro de subsidiaria - ID: ${subsidiary}`;
                            log.error(nameProcess, message);
                        }
                    }
                    else
                    {
                        let companyInfo = config.load({
                            type: config.Type.COMPANY_INFORMATION
                        });
                
                        if (!isEmpty(companyInfo))
                        {
                            dataCompany = true;

                            companyData.legalname = companyInfo.getValue({
                                fieldId: `legalname`
                            });

                            companyData.federalidnumber = companyInfo.getValue({
                                fieldId: `employerid`
                            });

                            companyData.idImg = companyInfo.getValue({
                                fieldId: `pagelogo`
                            });

                            let mainaddressSubrecord = companyInfo.getSubrecord({
                                fieldId: `mainaddress`
                            });
                            log.debug(nameProcess, `170 - mainaddressSubrecord: ${JSON.stringify(mainaddressSubrecord)}`);

                            if (!isEmpty(mainaddressSubrecord))
                            {
                                companyData.shipstate = mainaddressSubrecord.getValue({
                                    fieldId: `state`
                                });

                                companyData.addressee = mainaddressSubrecord.getValue({
                                    fieldId: `addressee`
                                });

                                companyData.addr1 = mainaddressSubrecord.getValue({
                                    fieldId: `addr1`
                                });

                                companyData.addr2 = mainaddressSubrecord.getValue({
                                    fieldId: `addr2`
                                });

                                companyData.addr3 = mainaddressSubrecord.getValue({
                                    fieldId: `addr3`
                                });

                                companyData.city = mainaddressSubrecord.getValue({
                                    fieldId: `city`
                                });
                            }
                        }
                        else
                        {
                            let message = `Error al cargar registro de Company Information`;
                            log.error(nameProcess, message);
                        }
                    }

                    let compSubInfoField = form.addField({
                        id: `custpage_company_sub_info`,
                        type: serverWidget.FieldType.LONGTEXT,
                        label: `custpage_company_sub_info`
                    });
                    if (dataCompany)
                    {
                        let array = [companyData]
                        compSubInfoField.defaultValue = JSON.stringify(array);
                    }

                    let customerField = form.addField({
                        id: `custpage_customer_name`,
                        type: serverWidget.FieldType.TEXT,
                        label: `custpage_customer_name`
                    });

                    if (!isEmpty(customer))
                    {
                        let customerArray = customer.split(` `);
                        log.debug(nameProcess, `226 - customerArray: ${JSON.stringify(customerArray)} - customerArray.length: ${customerArray.length}`);
                        let customerName = ``;

                        for (let i=1;  i < customerArray.length; i++)
                        {
                            customerName += `${customerArray[i]} `;
                            log.debug(nameProcess, `232 - customerArray[${i}]: ${customerArray[i]}`);
                        }
                        log.debug(nameProcess, `234 - customerName: ${customerName}`);
                        customerField.defaultValue = customerName;
                    }

                    let montoTotalField = form.addField({
                        id: `custpage_monto_total`,
                        type: serverWidget.FieldType.TEXT,
                        label: `custpage_monto_total`
                    });

                    if (!isEmpty(montoTotal))
                        montoTotalField.defaultValue = montoTotal;

                    let tipoCambioField = form.addField({
                        id: `custpage_tipo_cambio`,
                        type: serverWidget.FieldType.TEXT,
                        label: `custpage_tipo_cambio`
                    });

                    if (!isEmpty(tipoCambio))
                        tipoCambioField.defaultValue = tipoCambio;

                    let customerId = rec.getValue({
                        fieldId: `custrecord_ptly_letra_cliente`
                    });

                    let customerAddressId = rec.getValue({
                        fieldId: `custrecord_ptly_letra_direccion`
                    });
                
                    let direccionField = form.addField({
                        id: `custpage_direccion`,
                        type: serverWidget.FieldType.TEXTAREA,
                        label: `custpage_direccion`
                    });

                    log.debug(nameProcess, `270. customerId: ${customerId} - customerAddressId: ${customerAddressId}`);
                    if (!isEmpty(customerId))
                    {
                        let customerRecord = record.load({
                            type: `customer`,
                            id: customerId
                        });


                        log.debug(nameProcess, `279. customerRecord: ${JSON.stringify(customerRecord)}`);

                        if (!isEmpty(customerRecord))
                        {
                            let addresses = customerRecord.getLineCount({
                                sublistId: `addressbook`
                            });
                            log.debug(nameProcess, `286. addresses: ${addresses}`);

                            for (let i = 0; i < addresses; i++)
                            {
                                let id = customerRecord.getSublistValue({
                                    sublistId: `addressbook`,
                                    fieldId: `id`,
                                    line: i
                                });

                                log.debug(nameProcess,`296. addressbook-id: ${id} - customerAddressId: ${customerAddressId}`);
        
                                if (id == customerAddressId)
                                {    
                                    let customerAddress = customerRecord.getSublistSubrecord({
                                        sublistId: `addressbook`,
                                        fieldId: `addressbookaddress`,
                                        line: i
                                    });
        
                                    log.debug(nameProcess,`306. customerAddress: ${JSON.stringify(customerAddress)}`);

                                    let addrtext = customerAddress.getValue({
                                        fieldId: `addrtext`
                                    });
                                    let addr1 = customerAddress.getValue({
                                        fieldId: `addr1`
                                    });

                                    let state = customerAddress.getValue({
                                        fieldId: `state`
                                    });

                                    let country = customerAddress.getText({
                                        fieldId: `country`
                                    });


                                    if (!isEmpty(addr1))
                                        addrtext = `${addr1}\n`;

                                    if (!isEmpty(state))
                                        addrtext += `${state}\n`;

                                    if (!isEmpty(country))
                                        addrtext += `${country}\n`;

                                    log.debug(nameProcess,`312. addrtext: ${addrtext}`);

                                    if (!isEmpty(addrtext))
                                        direccionField.defaultValue = addrtext;

                                    break;
                                }
                            }
                        }
                    }

                    
                }
            //}
        }
        catch (e)
        {
            log.error(nameProcess, `Netsuite Exception beforeLoad - Details: ${JSON.stringify(e)}`);
        }
    }

    /**
     * Function definition to be triggered before record is loaded.
     *
     * @param {Object} scriptContext
     * @param {Record} scriptContext.newRecord - New record
     * @param {Record} scriptContext.oldRecord - Old record
     * @param {string} scriptContext.type - Trigger type
     * @Since 2015.2
     */
    function beforeSubmit(scriptContext) {
    }

    /**
     * Function definition to be triggered before record is loaded.
     *
     * @param {Object} scriptContext
     * @param {Record} scriptContext.newRecord - New record
     * @param {Record} scriptContext.oldRecord - Old record
     * @param {string} scriptContext.type - Trigger type
     * @Since 2015.2
     */
    function afterSubmit(scriptContext) {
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

    let getDocumentosCanjeados = (recId) => 
    {
       let arrayResult = [];

       try
       {
            let saveSearch = search.load({
                id: `customsearch_ptly_letra_impresion_datos`
            });

            let filtroId = search.createFilter({
                name: `custrecord_ptly_letra_det_fact_id`,
                operator: search.Operator.IS,
                values: recId
            });
            saveSearch.filters.push(filtroId);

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
                let object = {};
                object.id = completeResultSet[i].getValue({name: resultSearch.columns[0]});
                object.nroFactura = completeResultSet[i].getValue({name: resultSearch.columns[2]});
                object.fechaEmision = completeResultSet[i].getValue({name: resultSearch.columns[3]});
                object.fechaVencimiento = completeResultSet[i].getValue({name: resultSearch.columns[4]});
                object.montoTotal = completeResultSet[i].getValue({name: resultSearch.columns[5]});
                object.montoPendiente = completeResultSet[i].getValue({name: resultSearch.columns[6]});
                object.montoTotal2 = format.format({value:completeResultSet[i].getValue({name: resultSearch.columns[5]}), type: format.Type.CURRENCY});
                object.montoPendiente2 = format.format({value:completeResultSet[i].getValue({name: resultSearch.columns[6]}), type: format.Type.CURRENCY});
                arrayResult.push(object);
            }
           
           return arrayResult;
       }
       catch(e)
       {
           log.error(nameProcess,`376. Excepcion en function getDocumentosCanjeados - Detalles: ${JSON.stringify(e)}`);
           return arrayResult;
       }
    }

    let getLetrasGeneradas = (recId) => 
    {
       let arrayResult = [];

       try
       {
            let saveSearch = search.load({
                id: `customsearch_ptly_letra_impresion_datos2`
            });

            let filtroId = search.createFilter({
                name: `custrecord_ptly_letra_det_letra_id`,
                operator: search.Operator.IS,
                values: recId
            });
            saveSearch.filters.push(filtroId);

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
                let object = {};
                object.id = completeResultSet[i].getValue({name: resultSearch.columns[0]});
                object.nroLetra = completeResultSet[i].getValue({name: resultSearch.columns[1]});
                object.nroDocumento = completeResultSet[i].getValue({name: resultSearch.columns[2]});
                object.Dias = completeResultSet[i].getValue({name: resultSearch.columns[3]});
                object.fechaVencimiento = completeResultSet[i].getValue({name: resultSearch.columns[4]});
                object.montoTotal = completeResultSet[i].getValue({name: resultSearch.columns[5]});
                object.montoTotal2 = format.format({value:completeResultSet[i].getValue({name: resultSearch.columns[5]}), type: format.Type.CURRENCY});
                arrayResult.push(object);
            }
           
           return arrayResult;
       }
       catch(e)
       {
           log.error(nameProcess,`437. Excepcion en function getLetrasGeneradas - Detalles: ${JSON.stringify(e)}`);
           return arrayResult;
       }
    }

    return {
        beforeLoad: beforeLoad
    };
    
});
