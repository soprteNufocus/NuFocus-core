/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 * @NModuleScope SameAccount
 */

 define([`N/file`, `N/runtime`, `N/record`, `N/search`, 'N/render'],

 function(file, runtime, recordM, search, render) {

     const proceso = `PTLY - Imprimir Letras Cliente File (SL)`;
     /**
      * Definition of the Suitelet script trigger point.
      *
      * @param {Object} context
      * @param {ServerRequest} context.request - Encapsulation of the incoming request
      * @param {ServerResponse} context.response - Encapsulation of the Suitelet response
      * @Since 2015.2
      */
     let onRequest = (context) => {
        
        const script = runtime.getCurrentScript();
        log.audit(proceso, `23. Method: ${context.request.method} - Remaining usage: ${script.getRemainingUsage()} - time ${new Date()}`);

        try
        {
            let esOneWorld = false;
            let config = getConfig();
            log.debug(proceso, `29. config: ${JSON.stringify(config)} - esOneWorld: ${esOneWorld}`);
    
            if (config.length > 0)
            {
               esOneWorld = true;
            }

            let params = getParams();
            log.debug(proceso, `37 - params: ${JSON.stringify(params)}`);

            if (!isEmpty(params) && !params.error)
            {
                let renderer = render.create();
                let fileHtml = null;
                let idPlantilla = params.idPlantilla;
                let arrIds = null;
                let idTrans = context.request.parameters.idTrans;
                log.debug(proceso, `46 - idTrans: ${JSON.stringify(idTrans)}`);
                if (!isEmpty(idTrans))
                {
                    arrIds= idTrans.toString().split(`,`);
                }
                else
                {
                    arrIds = [];
                }

                let idFolder = params.idFolder;
                let objeto = { error: false, message: ``, idFile: null };
                
                log.debug(proceso, `59 - idPlantilla: ${idPlantilla}`);

                if (arrIds.length > 0)
                {
                    if (!isEmpty(idPlantilla))
                    {
                        fileHtml = file.load({
                            id: idPlantilla
                        });

                        log.debug(proceso, `69 - fileHtml: ${JSON.stringify(fileHtml)}`);

                        let template = fileHtml.getContents(); //get the contents
                        template = "<?xml version=\"1.0\"?>\n<!DOCTYPE pdf PUBLIC \"-//big.faceless.org//report\" \"report-1.1.dtd\">" + template;
                        renderer.templateContent = template; 

                        log.debug(proceso, `75 - template: ${JSON.stringify(template)}`);
                        log.debug(proceso, `76 - arrIds: ${JSON.stringify(arrIds)}`);

                        let dataLetras = getLetras(arrIds);
                        log.debug(proceso, `79 - dataLetras: ${JSON.stringify(dataLetras)}`);

                        if (dataLetras.length > 0)
                        {
                            let subsidiary = {};

                            if (esOneWorld)
                            {
                                let recSubsidiary =  recordM.load({
                                    type: `subsidiary`,
                                    id: dataLetras[0].subsidiaryid
                                });
        
                                log.debug(proceso, `92 - recSubsidiary: ${JSON.stringify(recSubsidiary)}`);
        
                                if (!isEmpty(recSubsidiary))
                                {
                                    subsidiary.custrecord_nf_nombrerepresentantelegal = recSubsidiary.getValue({
                                        fieldId: `custrecord_nf_nombrerepresentantelegal`
                                    });
        
                                    subsidiary.mainaddress_text = recSubsidiary.getValue({
                                        fieldId: `mainaddress_text`
                                    });
        
                                    subsidiary.federalidnumber = recSubsidiary.getValue({
                                        fieldId: `federalidnumber`
                                    });
        
                                    subsidiary.custrecord_nf_documentorepresentantelega = recSubsidiary.getValue({
                                        fieldId: `custrecord_nf_documentorepresentantelega`
                                    });
        
                                    let mainaddressSubrecord = recSubsidiary.getSubrecord({
                                        fieldId: 'mainaddress'
                                    });
                                    log.debug(proceso, `115 - mainaddressSubrecord: ${JSON.stringify(mainaddressSubrecord)}`);
        
                                    if (!isEmpty(mainaddressSubrecord))
                                    {
                                        subsidiary.shipstate = mainaddressSubrecord.getValue({
                                            fieldId: `state`
                                        });
        
                                        subsidiary.addressee = mainaddressSubrecord.getValue({
                                            fieldId: `addressee`
                                        });
        
                                        subsidiary.addr1 = mainaddressSubrecord.getValue({
                                            fieldId: `addr1`
                                        });
        
                                        subsidiary.addr2 = mainaddressSubrecord.getValue({
                                            fieldId: `addr2`
                                        });
        
                                        subsidiary.addr3 = mainaddressSubrecord.getValue({
                                            fieldId: `addr3`
                                        });
        
                                        subsidiary.city = mainaddressSubrecord.getValue({
                                            fieldId: `city`
                                        });
                                    }
        
                                    let record = {};
                                    record.dataLetras = dataLetras;
                                    record.subsidiary = subsidiary;
                                    log.debug(proceso, `147 - subsidiary: ${JSON.stringify(subsidiary)} - record: ${JSON.stringify(record)}`);
                
                                    renderer.addCustomDataSource({
                                        format: render.DataSource.OBJECT,
                                        alias: `record`,
                                        data: record
                                    });
                
                                    let namePDF = `${params.fileName}.pdf`;
                                    let stringPDF = renderer.renderAsString();
                                    log.debug(proceso, `157 - stringPDF: ${JSON.stringify(stringPDF)}`);
                                    let renderPDF = render.xmlToPdf({
                                        xmlString: stringPDF
                                    });
                                    log.debug(proceso, `161 - record: ${JSON.stringify(renderPDF)}`);
                                    renderPDF.name = namePDF;
                                    let idFile;
                
                                    if (!isEmpty(idFolder))
                                    {
                                        renderPDF.folder = idFolder;
                                        renderPDF.isOnline = true;
                                        idFile = renderPDF.save();
                                        log.debug(proceso, `170 - record: ${JSON.stringify(renderPDF)}`);
                                        if (!isEmpty(idFile))
                                        {
                                            objeto.idFile = idFile;
                                        }
                                        log.audit(proceso, `175. Remaining usage: ${script.getRemainingUsage()} - time ${new Date()}`);
                                        context.response.write(JSON.stringify(objeto));
                                    }
                                }
                                else
                                {
                                    let message = `Error al cargar registro de subsidiaria - ID: ${dataLetras[0].subsidiaryid}`;
                                    objeto.error = true;
                                    objeto.message = message;
                                    log.error(proceso, message);
                                    context.response.writeLine(JSON.stringify(objeto));
                                    return true;
                                }
                            }
                            else
                            {

                            }
                        }
                        else
                        {
                            let message = `Error al cargar datos de transacciones, no se encontro resultados - IDs: ${JSON.stringify(arrIds)}`;
                            objeto.error = true;
                            objeto.message = message;
                            log.error(proceso, message);
                            context.response.writeLine(JSON.stringify(objeto));
                            return true;
                        }
                    
                    }
                    else
                    {
                        let message = `No se recibio ID de Plantilla`;
                        objeto.error = true;
                        objeto.message = message;
                        log.error(proceso, message);
                        context.response.writeLine(JSON.stringify(objeto));
                        return true;
                    }
                }
                else
                {
                    let message = `No se recibio ID de transacciones`;
                    objeto.error = true;
                    objeto.message = message;
                    log.error(proceso, message);
                    context.response.writeLine(JSON.stringify(objeto));
                    return true;
                }
            }
            else
            {
                log.error(proceso, `Error al cargar los parametros del script - Detalle: params: ${JSON.stringify(params)}`);
            }
         }
         catch (excepcion)
         {
             log.error(proceso, `Excepcion general del proceso - Excepcion : ${JSON.stringify(excepcion)}`);
         }
     }

     let getLetras = (arrayId) => 
     {
        let arrayResult = [];

        try
        {
            let saveSearch = search.load({
                id: `customsearch_ptly_impresion_letras`
            });

            if (arrayId.length > 0)
            {
                let filtroId = search.createFilter({
                    name: `internalid`,
                    operator: search.Operator.ANYOF,
                    values: arrayId
                });
                saveSearch.filters.push(filtroId);
            }
    
            let resultSearch = saveSearch.run();
            let resultIndex = 0;
            let resultStep = 1000; // Number of records returned in one step (maximum is 1000)
            let resultado; // temporary letiable used to store the result set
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
                let objTransac = new Object();
                objTransac.internalid = completeResultSet[i].getValue({name: resultSearch.columns[0]});
                objTransac.tranid = completeResultSet[i].getValue({name: resultSearch.columns[26]});
                objTransac.entityid = completeResultSet[i].getValue({name: resultSearch.columns[4]});
                objTransac.trandate = completeResultSet[i].getValue({name: resultSearch.columns[1]});
                objTransac.duedate = completeResultSet[i].getValue({name: resultSearch.columns[5]});
                objTransac.currencysymbol = completeResultSet[i].getValue({name: resultSearch.columns[6]});
                objTransac.custbody_ptly_importe_en_letras = completeResultSet[i].getValue({name: resultSearch.columns[7]});
                objTransac.companyname = completeResultSet[i].getValue({name: resultSearch.columns[8]});
                objTransac.billaddressee = completeResultSet[i].getValue({name: resultSearch.columns[9]});
                objTransac.entityvatregnumber = completeResultSet[i].getValue({name: resultSearch.columns[10]});
                objTransac.entityphone = completeResultSet[i].getValue({name: resultSearch.columns[11]});
                objTransac.subsidiaryid = completeResultSet[i].getValue({name: resultSearch.columns[12]});
                objTransac.currencyname = completeResultSet[i].getValue({name: resultSearch.columns[13]});
                objTransac.custentity_ns_aval_ref = completeResultSet[i].getValue({name: resultSearch.columns[14]});
                objTransac.custentity_ns_aval_num_doc = completeResultSet[i].getValue({name: resultSearch.columns[15]});
                objTransac.custentity_ns_aval_direc = completeResultSet[i].getValue({name: resultSearch.columns[16]});
                objTransac.custentity_ns_aval_tef = completeResultSet[i].getValue({name: resultSearch.columns[17]});
                objTransac.custentity_ns_aval_rs = completeResultSet[i].getValue({name: resultSearch.columns[18]});
                objTransac.custentity_nf_nsnombrerepresentantelegal = completeResultSet[i].getValue({name: resultSearch.columns[19]});
                objTransac.custentity_nf_nsdocumentorepresentantele = completeResultSet[i].getValue({name: resultSearch.columns[20]});
                objTransac.billaddr1 = completeResultSet[i].getValue({name: resultSearch.columns[21]});
                objTransac.billstate = completeResultSet[i].getValue({name: resultSearch.columns[22]});
                objTransac.origtotal = completeResultSet[i].getValue({name: resultSearch.columns[23]});
                objTransac.custrecord_ptly_letra_facturas = completeResultSet[i].getValue({name: resultSearch.columns[25]});
                arrayResult.push(objTransac);
            }
            
            return arrayResult;
        }
        catch(e)
        {
            log.error(proceso, `Excepcion en function getLetras - Detalles: ${JSON.stringify(e)}`);
            return arrayResult;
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
        
        let response = { error: false, mensaje:'', contextocrear:'', contextomodificar:'' };
        
        try {
            let currScript = runtime.getCurrentScript();
            response.ids = currScript.getParameter('custscript_ptly_impr_letra_file_sl_1');
            response.idPlantilla = currScript.getParameter('custscript_ptly_impr_letra_file_sl_2');
            response.idFolder = currScript.getParameter('custscript_ptly_impr_letra_file_sl_3');
            response.fileName = currScript.getParameter('custscript_ptly_impr_letra_file_sl_4');
        } catch (e) {
            response.error = true;
            response.mensaje = "Netsuite Error - Excepción: " + e.message;
        }

        return response;
    }

     return {
         onRequest: onRequest
     };
 });