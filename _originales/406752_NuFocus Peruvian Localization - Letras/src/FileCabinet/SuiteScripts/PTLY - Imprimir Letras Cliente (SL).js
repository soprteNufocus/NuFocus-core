/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 * @NModuleScope SameAccount
 */

 define([`N/ui/serverWidget`, `N/runtime`, `N/format`, `N/url`, `N/search`, 'N/url', 'N/https', 'N/file'],

 function(serverWidget, runtime, format, url, search, url, https, file) {

     const proceso = `PTLY - Imprimir Letras Cliente (SL)`;
     /**
      * Definition of the Suitelet script trigger point.
      *
      * @param {Object} context
      * @param {ServerRequest} context.request - Encapsulation of the incoming request
      * @param {ServerResponse} context.response - Encapsulation of the Suitelet response
      * @Since 2015.2
      */
     function onRequest(context) {

         log.audit(proceso, `INICIO - Metodo: ${context.request.method}`);

         try
         {    
             let esOneWorld = false;
             let resultado = null;
             let subsidiaria = null;
             let config = getConfig();
             log.debug(proceso, `30. config: ${JSON.stringify(config)} - esOneWorld: ${esOneWorld}`);

             if (config.length > 0)
             {
                esOneWorld = true;
             }

             let form = serverWidget.createForm({
                 title: `Impresión de Letras`
             });

             form.clientScriptModulePath = `./PTLY - Imprimir Letras Cliente (CL).js`

             form.addFieldGroup({
                 id: `filtros`,
                 label: `Criterios de búsqueda`
             });

             form.addTab({
                 id: `tabdetalle`,
                 label: `Pago de Facturas`
             });
             
             form.addSubtab({
                 id: `tabbusqueda`,
                 label: `Letras`,
                 tab: `tabdetalle`
             });

             let btnAccion = form.addField({
                 id: `custpage_accion`,
                 label: `Accion:`,
                 type: serverWidget.FieldType.TEXT,
                 container: `filtros`
             }).updateDisplayType({
                 displayType: serverWidget.FieldDisplayType.HIDDEN
             });

             if (esOneWorld)
             {
                subsidiaria = form.addField({
                    id: `subsidiaria`,
                    type: serverWidget.FieldType.SELECT,
                    label: `Subsidiaria`,
                    source: `subsidiary`,
                    container: `filtros`
                });
             }

             //CLIENTE - FILTRO
             let cliente = form.addField({
                 id: `cliente`,
                 type: serverWidget.FieldType.SELECT,
                 label: `Cliente`,
                 source: `customer`,
                 container: `filtros`
             });

             //MONEDA - FILTRO
             let moneda = form.addField({
                 id: `moneda`,
                 type: serverWidget.FieldType.SELECT,
                 label: `Moneda`,
                 source: `currency`,
                 container: `filtros`
             });

             //FECHA DESDE - FILTRO
             let fechaDesde = form.addField({
                 id: `fechadesde`,
                 type: serverWidget.FieldType.DATE,
                 label: `Fecha desde`,
                 container: `filtros`                    
             });

             //FECHA HASTA - FILTRO
             let fechaHasta = form.addField({
                 id: `fechahasta`,
                 type: serverWidget.FieldType.DATE,
                 label: `Fecha hasta`,
                 container: `filtros`
             });
         
             let fechaServidor = new Date();
             let fechaLocal = format.format({
                 value: fechaServidor,
                 type: format.Type.DATE,
                 timezone: format.Timezone.AMERICA_BOGOTA // Lima - Peru
             });
             let fechaLocalDate = format.parse({
                 value: fechaLocal,
                 type: format.Type.DATE,
                 timezone: format.Timezone.AMERICA_BOGOTA // Lima - Peru
             });

             if (context.request.method === `GET` && !isEmpty(fechaLocalDate))
             {
                 fechaDesde.defaultValue = fechaLocalDate;
                 fechaHasta.defaultValue = fechaLocalDate;
             }
             else
             {
                 if(!isEmpty(context.request.parameters.fechadesde))
                 {
                     fechaDesde.defaultValue = context.request.parameters.fechadesde;
                 }
 
                 if (!isEmpty(context.request.parameters.fechahasta))
                 {
                     fechaHasta.defaultValue = context.request.parameters.fechahasta;
                 }
             }

             if (esOneWorld)
             {
                 if (!isEmpty(context.request.parameters.subsidiaria))
                 {
                     subsidiaria.defaultValue = context.request.parameters.subsidiaria;
                 }
             }

             if (!isEmpty(context.request.parameters.cliente))
             {
                 cliente.defaultValue = context.request.parameters.cliente;
             }

             if (!isEmpty(context.request.parameters.moneda))
             {
                 moneda.defaultValue = context.request.parameters.moneda;
             }

             cliente.isMandatory = true;
             moneda.isMandatory = true;
             fechaDesde.isMandatory = true;
             fechaHasta.isMandatory = true;
             if (esOneWorld)
                 subsidiaria.isMandatory   = true;

             //INICIO - SUBLISTA LETRAS EMITIDAS
             let sublistLetras = form.addSublist({
                 id: `letras`,
                 type: serverWidget.SublistType.LIST,
                 label: `Letras`,
                 tab: `tabbusqueda`
             });

             sublistLetras.addField({
                 id: `chkapply`,
                 label: `Seleccionar`,
                 type: serverWidget.FieldType.CHECKBOX,
             }).updateDisplayType({
                 displayType: serverWidget.FieldDisplayType.NORMAL
             });

             sublistLetras.addField({
                 id: `idinterno`,
                 label: `ID Interno`,
                 type: serverWidget.FieldType.TEXT,
             }).updateDisplayType({
                 displayType: serverWidget.FieldDisplayType.DISABLED
             });

             sublistLetras.addField({
                 id: `fecha_emision`,
                 label: `Fecha`,
                 type: serverWidget.FieldType.TEXT,
             }).updateDisplayType({
                 displayType: serverWidget.FieldDisplayType.DISABLED
             });      

             sublistLetras.addField({
                 id: `referencia`,
                 label: `Ref`,
                 type: serverWidget.FieldType.TEXT,
             }).updateDisplayType({
                 displayType: serverWidget.FieldDisplayType.DISABLED
             });    
             
             sublistLetras.addField({
                id: `estado`,
                label: `Estado`,
                type: serverWidget.FieldType.TEXT,
            }).updateDisplayType({
                displayType: serverWidget.FieldDisplayType.DISABLED
            }); 

             sublistLetras.addField({
                 id: `importe`,
                 label: `Importe`,
                 type: serverWidget.FieldType.CURRENCY,
             }).updateDisplayType({
                 displayType: serverWidget.FieldDisplayType.DISABLED
             });

             sublistLetras.addMarkAllButtons();
             //FIN - SUBLISTA LETRAS

             form.addSubmitButton({
                 label: `Buscar transacciones`
             });

             form.addButton({
                 id: `custpage_btgenoc`,
                 label: `Generar PDF`,
                 functionName: `procesar`
             });

             let infoResultado = form.addField({
                 id: `custpage_resultado`,
                 label: `Resultados`,
                 type: serverWidget.FieldType.INLINEHTML
             });

             if (context.request.method === `GET`)
             {
                 context.response.writePage(form);
             }
             else
             {
                 let sAccion = isEmpty(context.request.parameters.custpage_accion) ? context.request.parameters.submitter : context.request.parameters.custpage_accion;
                 log.debug(proceso, `250. sAccion : ${sAccion}`);

                 switch (sAccion)
                 {
                     case `PROCESAR`:
                         let mensaje = ``;

                         resultado = generarPDF(sublistLetras, context.request);
                         log.debug(proceso,`258. resultado: ${JSON.stringify(resultado)}`)

                         if (!isEmpty(resultado) && resultado.error == true)
                         {
                             mensaje = resultado.mensaje;
                             log.error(proceso, `Error procesando transacciones a actualizar - Detalles ${mensaje}`);
                             infoResultado.defaultValue = `<font color="red"><br>${mensaje}</font>`;
                         }
                         else
                         {
                            mensaje = `Archivo PDF generado. `;
                            infoResultado.defaultValue = `<font color="red"><br>${mensaje}Se ha generado el siguiente <a href="${resultado.linkFile}" target="_blank">link temporal</a>. Por favor, descargar.</font>`;
                         }
                         context.response.writePage(form);
                         break;

                     case `Buscar transacciones`:
                         let mensajeAux = ``;
                         
                         resultado = cargarLetrasEmitidas(sublistLetras, context.request, esOneWorld);

                         log.debug(proceso, `279. resultado: ${JSON.stringify(resultado)}`);

                         if (!isEmpty(resultado) && resultado.error == true)
                         {
                             mensajeAux = resultado.mensaje;
                             log.error(proceso, `Error consultando transacciones - Detalles ${mensajeAux}`);
                         }

                         infoResultado.defaultValue = `<font color="red"><br>${mensajeAux}</font>`;
                         context.response.writePage(form);
                         break;
                 }
             }
         }
         catch (excepcion)
         {
             log.error(proceso, `Excepcion general del proceso - Excepcion : ${JSON.stringify(excepcion)}`);
         }
     }


     let generarPDF = (sublistLetras, request) =>
     {    
         log.debug(proceso, `302. sublistLetras: ${JSON.stringify(sublistLetras)} - request: ${JSON.stringify(request)}`);
         let arrayTransProc = [];
         let transacSeleccionada = false;
         let respuesta = {error: false, mensaje: ``, estado: ``, idLog: null, linkFile: null };
         try
         {
             if (!isEmpty(request.parameters.letrasdata))
             {
                 let delimiterCampos = /\u0001/;
                 let delimiterArray = /\u0002/;
                 let sublista = request.parameters.letrasdata.split(delimiterArray);
                 let arrTransacciones = [];

                 if (!isEmpty(sublista) && sublista.length > 0)
                 {
                     if (!isEmpty(sublista) && sublista.length > 0)
                     {
                         for (let i = 0; respuesta.error == false && i < sublista.length; i++)
                         {
                             if (!isEmpty(sublista[i]))
                             {
                                 let columnas = sublista[i].split(delimiterCampos);

                                 if (!isEmpty(sublista) && sublista.length > 0)
                                 {
                                    let procesar = columnas[0];

                                     if (procesar == `T`)
                                     {
                                        let idLetra = columnas[1];
    
                                        if (!isEmpty(idLetra))
                                        {
                                            arrTransacciones.push(idLetra);
                                        }

                                        transacSeleccionada = true;
                                        let idInternoTransac  = columnas[1];

                                         if(!isEmpty(idInternoTransac))
                                         {
                                             arrayTransProc.push(idInternoTransac);
                                         }
                                         else
                                         {
                                             respuesta.error = true;
                                             respuesta.mensaje = `No se pudo Obtener el ID Interno de la transacción de LETRAS`;
                                         }
                                     }
                                 }
                                 else
                                 {
                                     respuesta.error = true;
                                     respuesta.mensaje = `No se pudo obtener las columnas de la sublista de LETRAS`;
                                 }
                             }
                             else
                             {
                                 respuesta.error = false;
                                 respuesta.mensaje = `No se pudo Obtener el contenido de la sublista de LETRAS`;
                             }
                         }
                     }

                     if ((!transacSeleccionada) || (!respuesta.error && !transacSeleccionada) || (!respuesta.error && (isEmpty(arrayTransProc) || arrayTransProc.length == 0)))
                     {
                         respuesta.error = true;
                         respuesta.mensaje = `Información: No se selecciono ninguna transacción para generar PDF, por favor verifique.`;
                     }

                     if (!respuesta.error && arrayTransProc.length > 0)
                     {
                        if (arrTransacciones.length > 0)
                        {
                            let params = {};
                            params.idTrans = arrayTransProc.toString();
            
                            log.debug(proceso, `379. params: ${JSON.stringify(params)}`);
            
                            let new_url = url.resolveScript({
                                scriptId: 'customscript_ptly_impr_letra_file_sl',
                                deploymentId: 'customdeploy1',
                                returnExternalUrl: true
                            });
                            log.debug(proceso, `386. new_url: ${JSON.stringify(new_url)}`);
            
                            let response = https.post({
                                url: new_url,
                                body: params
                            });
                            log.debug(proceso, `392. response: ${JSON.stringify(response)}`);

                            if (response.code == 200)
                            {
                                let resp = JSON.parse(response.body);    
                                log.debug(proceso, `397. resp: ${JSON.stringify(resp)}`);
                                let filePDFid = resp.idFile;
                                log.debug(proceso, `399. filePDFid: ${JSON.stringify(filePDFid)}`);

                                if (!resp.error)
                                {
                                    if (!isEmpty(filePDFid))
                                    {
                                        let filePDF = file.load({
                                            id: filePDFid
                                        });
                                        log.debug(proceso, `408. filePDF.url: ${filePDF.url} - filePDF: ${JSON.stringify(filePDF)}`);
                                        if (!isEmpty(filePDF))
                                        {
                                            var accountId = runtime.accountId;
                                            let domain = url.resolveDomain({
                                                hostType: url.HostType.APPLICATION,
                                                accountId: accountId
                                            });
                                            log.debug(proceso, `416. domain: ${JSON.stringify(domain)}`);
            
                                            let extUrlFile = `https://${domain}${filePDF.url}`;
                                            log.debug(proceso, `419. extUrlFile: ${extUrlFile}`);
            
                                            if (!isEmpty(extUrlFile))
                                            {
                                                respuesta.linkFile = extUrlFile;
                                            }
                                            else
                                            {
                                                let mensaje = `No existe URL Externa para el archihvo PDF. IDs ${JSON.stringify(params)}`;
                                                log.error(proceso, mensaje);
                                                respuesta.error = true;
                                                responseObj.mensaje = mensaje;
                                            }
                                        }
                                        else
                                        {
                                            let mensaje = `Error al crear archivo y guardar archivo PDF - IDs: ${JSON.stringify(params)}`;
                                            log.error(proceso, mensaje);
                                            respuesta.error = true;
                                            responseObj.mensaje = mensaje;
                                        }
                                    }
                                    else
                                    {
                                        let mensaje = `Error: ID archivo PDF es nulo - Detalle: ${JSON.stringify(resp)}`;
                                        log.error(proceso, mensaje);
                                        respuesta.error = true;
                                        responseObj.mensaje = mensaje;
                                    }
                                }
                                else
                                {
                                    let mensaje = `Error al generar archivo PDF - Detalle: ${JSON.stringify(resp)}`;
                                    log.error(proceso, mensaje);
                                    respuesta.error = true;
                                    responseObj.mensaje = mensaje;
                                }

                                return respuesta;
                            }		
                            else
                            {
                                respuesta.error = true;
                                respuesta.mensaje = `Error al invocar Suitelet de generación de archivo PDF Letras Deudores - Codigo de error: ${response.code} - Detalles : ${JSON.stringify(response.body)}`;
                            }
                        }
                     }
                     log.debug(proceso, `466. respuesta: ${JSON.stringify(respuesta)}`);
                 }
                 else
                 {
                     respuesta.error = true;
                     respuesta.mensaje = `No se pudo obtener registros de la sublista de LETRAS`;
                 }
             }
             else
             {
                 respuesta.error = true;
                 respuesta.mensaje = `No hay nada para procesar (No se pudo obtener sublista de LETRAS)`;
             }
         }
         catch (excepcion)
         {
             respuesta.error = true;
             respuesta.mensaje = `Excepcion generando archivo PDF - Detalle: ${JSON.stringify(excepcion)}`;
             log.error(proceso, respuesta.mensaje);
         }
         return respuesta;
     }

     let cargarLetrasEmitidas = (sublistLetras, request, esOneWorld) => {

         log.debug(proceso, `INICIO - Cargar Letras`);
         let respuesta = new Object();
         respuesta.error = false;
         respuesta.mensaje = ``;

         try
         {
            let arrResults = [];
            log.debug(proceso,`499. esOneWorld: ${esOneWorld} - request.parameters: ${JSON.stringify(request.parameters)}`);

            let objParameters = {};
            objParameters.subsidiaria = request.parameters.subsidiaria;
            objParameters.cliente = request.parameters.cliente;
            objParameters.moneda = request.parameters.moneda;
            objParameters.fechadesde = request.parameters.fechadesde;
            objParameters.fechahasta = request.parameters.fechahasta;
            objParameters.esOneWorld = esOneWorld;

            arrResults = getLetras(objParameters);
            log.debug(proceso,`510. arrResults: ${JSON.stringify(arrResults)}`);

             if (arrResults.length > 0)
             {
                 let i = 0;
                 log.debug(proceso,`515. arrResults: ${JSON.stringify(arrResults)}`);

                 while (!isEmpty(arrResults) && arrResults.length > 0 && i < arrResults.length)
                 {
                     let idInterno = arrResults[i].idInterno;         
                     let fecha_emision = arrResults[i].fecha_emision;
                     let referencia = arrResults[i].referencia;
                     let importe = arrResults[i].importe;
                     let estado = arrResults[i].estado;

                     if (!isEmpty(idInterno))
                     {
                         sublistLetras.setSublistValue({
                             id: `idinterno`,
                             line: i,
                             value: idInterno
                         });
                     }

                     if (!isEmpty(fecha_emision) && fecha_emision.length > 0)
                     {
                         sublistLetras.setSublistValue({
                             id: `fecha_emision`,
                             line: i,
                             value: fecha_emision
                         });
                     }

                     if (!isEmpty(referencia))
                     {
                         sublistLetras.setSublistValue({
                             id: `referencia`,
                             line: i,
                             value: referencia
                         });
                     }

                     if (!isEmpty(estado))
                     {
                         sublistLetras.setSublistValue({
                             id: `estado`,
                             line: i,
                             value: estado
                         });
                     }

                     if (!isEmpty(importe))
                     {
                         sublistLetras.setSublistValue({
                             id: `importe`,
                             line: i,
                             value: importe
                         });
                     }
                     i++;
                 }
             }
             else
             {
                 respuesta.error = true;
                 respuesta.mensaje = `Información: No se encontraron transacciones de letra con los parametros indicados, por favor verifique.`;
                 log.audit(proceso, `FIN de buscar transacciones - No se encontraron resultados`);
             }
         }
         catch (excepcion)
         {
             respuesta.error = true;
             respuesta.mensaje = `${proceso} - Excepcion consultando transacciones de letra ${JSON.stringify(excepcion)}`;
             log.error(proceso, `Excepcion consultando transacciones de letra ${JSON.stringify(excepcion)}`);
         }

         log.debug(proceso, `FIN - Cargar Letras`);
         return respuesta;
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


     let getLetras = (objectParams) => 
     {
        log.debug(proceso,`624. objectParams: ${JSON.stringify(objectParams)}`);

        let arrayResult = [];

        try
        {
            let saveSearch = search.load({
                id: `customsearch_ptly_impresion_letras`
            });

            if (objectParams.esOneWorld)
            {
                let filtroSubsidiary = search.createFilter({
                    name: `subsidiary`,
                    operator: search.Operator.IS,
                    values: objectParams.subsidiaria
                });
                saveSearch.filters.push(filtroSubsidiary);
            }

            let filtroCustomer = search.createFilter({
                name: `entity`,
                operator: search.Operator.IS,
                values: objectParams.cliente
            });
            saveSearch.filters.push(filtroCustomer);

            let filtroCurrency = search.createFilter({
                name: `currency`,
                operator: search.Operator.IS,
                values: objectParams.moneda
            });
            saveSearch.filters.push(filtroCurrency);
    
            let filtroFromDate = search.createFilter({
                name: `trandate`,
                operator: search.Operator.ONORAFTER,
                values: objectParams.fechadesde
            });
            saveSearch.filters.push(filtroFromDate);

            let filtroEndDate = search.createFilter({
                name: `trandate`,
                operator: search.Operator.ONORBEFORE,
                values: objectParams.fechahasta
            });
            saveSearch.filters.push(filtroEndDate);
    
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
                let objTransac = new Object();
                objTransac.idInterno = completeResultSet[i].getValue({name: resultSearch.columns[0]});
                objTransac.fecha_emision = completeResultSet[i].getValue({name: resultSearch.columns[1]});
                objTransac.referencia = completeResultSet[i].getValue({name: resultSearch.columns[2]});
                objTransac.importe = completeResultSet[i].getValue({name: resultSearch.columns[3]});
                objTransac.estado = completeResultSet[i].getValue({name: resultSearch.columns[24]});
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
         onRequest: onRequest
     };
 });