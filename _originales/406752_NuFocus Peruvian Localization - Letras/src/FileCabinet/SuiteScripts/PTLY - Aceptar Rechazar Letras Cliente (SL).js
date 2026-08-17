/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 * @NModuleScope SameAccount
 */

 define([`N/ui/serverWidget`, `N/runtime`, `N/format`, `N/url`, `N/record`, `N/search`],

 function(serverWidget, runtime, format, url, record, search) {

     const proceso = `PTLY - Aceptar Rechazar Letras Cliente (SL)`;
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
                 title: `Aceptar/Rechazar Letras de Cliente`
             });

             form.clientScriptModulePath = `./PTLY - Aceptar Rechazar Letras Cliente (CL).js`

             form.addFieldGroup({
                 id: `filtros`,
                 label: `Criterios de búsqueda`
             });

             form.addFieldGroup({
                id: `filtros2`,
                label: `Criterios de proceso`
            });

             form.addTab({
                 id: `tabdetalle`,
                 label: `Pago de Facturas`
             });
             
             form.addSubtab({
                 id: `tabbusqueda`,
                 label: `Letras Enviadas`,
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

             let aceptar = form.addField({
                id: `custpage_radio`,
                label: `Aceptar`,
                type: serverWidget.FieldType.RADIO,
                source: `1`,
                container: `filtros2`
            });

            let rechazar = form.addField({
                id: `custpage_radio`,
                label: `Rechazar`,
                type: serverWidget.FieldType.RADIO,
                source: `2`,
                container: `filtros2`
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
                 aceptar.defaultValue = `1`;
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

             //log.debug(proceso, `179. context.request.parameters.custpage_radio: ${context.request.parameters.custpage_radio}`);

             if (!isEmpty(context.request.parameters.custpage_radio))
             {
                if(context.request.parameters.custpage_radio==1)
                {
                    aceptar.defaultValue = `1`;
                }
                else
                {
                    if(context.request.parameters.custpage_radio==2)
                        rechazar.defaultValue = `2`;
                }
             }

             cliente.isMandatory = true;
             moneda.isMandatory = true;
             fechaDesde.isMandatory = true;
             fechaHasta.isMandatory = true;
             if (esOneWorld)
                 subsidiaria.isMandatory   = true;

             //INICIO - SUBLISTA LETRAS ENVIADAS
             let sublistLetrasEnviadas = form.addSublist({
                 id: `letrasenviadas`,
                 type: serverWidget.SublistType.LIST,
                 label: `Letras Enviadas`,
                 tab: `tabbusqueda`
             });

             sublistLetrasEnviadas.addField({
                 id: `chkapply`,
                 label: `Seleccionar`,
                 type: serverWidget.FieldType.CHECKBOX,
             }).updateDisplayType({
                 displayType: serverWidget.FieldDisplayType.NORMAL
             });

             sublistLetrasEnviadas.addField({
                 id: `idinterno`,
                 label: `ID Interno`,
                 type: serverWidget.FieldType.TEXT,
             }).updateDisplayType({
                 displayType: serverWidget.FieldDisplayType.DISABLED
             });

             sublistLetrasEnviadas.addField({
                 id: `fecha_emision`,
                 label: `Fecha`,
                 type: serverWidget.FieldType.TEXT,
             }).updateDisplayType({
                 displayType: serverWidget.FieldDisplayType.DISABLED
             });      

             sublistLetrasEnviadas.addField({
                 id: `referencia`,
                 label: `Ref`,
                 type: serverWidget.FieldType.TEXT,
             }).updateDisplayType({
                 displayType: serverWidget.FieldDisplayType.DISABLED
             });        

             sublistLetrasEnviadas.addField({
                 id: `importe`,
                 label: `Importe`,
                 type: serverWidget.FieldType.CURRENCY,
             }).updateDisplayType({
                 displayType: serverWidget.FieldDisplayType.DISABLED
             });

             sublistLetrasEnviadas.addField({
                id: `idregletra`,
                label: `ID Reg Letra`,
                type: serverWidget.FieldType.TEXT,
            }).updateDisplayType({
                displayType: serverWidget.FieldDisplayType.HIDDEN
            });

            sublistLetrasEnviadas.addField({
                id: `idinvoices`,
                label: `ID Invoices`,
                type: serverWidget.FieldType.TEXT,
            }).updateDisplayType({
                displayType: serverWidget.FieldDisplayType.HIDDEN
            });

             sublistLetrasEnviadas.addMarkAllButtons();
             //FIN - SUBLISTA LETRAS

             form.addSubmitButton({
                 label: `Buscar transacciones`
             });

             form.addButton({
                 id: `custpage_btgenoc`,
                 label: `Procesar`,
                 functionName: `procesarLetraCliente`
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
                 log.debug(proceso, `LINE 239. sAccion : ${sAccion}`);

                 switch (sAccion)
                 {
                     case `PROCESAR`:
                         let mensaje = ``;

                         resultado = procesarInfoLogProc(sublistLetrasEnviadas, context.request);
                         log.debug(proceso,`287. resultado: ${JSON.stringify(resultado)}`)

                         if (!isEmpty(resultado) && resultado.error == true)
                         {
                             mensaje = resultado.mensaje;
                             log.error(proceso, `Error procesando transacciones a actualizar - Detalles ${mensaje}`);
                             infoResultado.defaultValue = `<font color="red"><br>${mensaje}</font>`;
                         }
                         else
                         {
                            mensaje = `La(s) transaccion(es) se ha(n) encolado para ser procesada(s). Puede seguir el proceso a traves del siguiente `;
                            infoResultado.defaultValue = `<font color="red"><br>${mensaje}<a href="${resultado.linkLog}">link.</a></font>`;
                         }
                         context.response.writePage(form);
                         break;

                     case `Buscar transacciones`:
                         let mensajeAux = ``;
                         
                         resultado = cargarLetrasEnviadas(sublistLetrasEnviadas, context.request, esOneWorld);

                         log.debug(proceso, `308. resultado: ${JSON.stringify(resultado)}`);

                         if (!isEmpty(resultado) && resultado.error == true)
                         {
                             mensajeAux = resultado.mensaje;
                             log.error(proceso, `Error consultando transacciones - Detalles ${mensajeAux}`);
                         }

                         infoResultado.defaultValue = `<font color="red">${mensajeAux}</font>`;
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

     let procesarInfoLogProc = (sublistLetrasEnviadas, request) =>
     {    
         log.debug(proceso, `330. sublistLetrasEnviadas: ${JSON.stringify(sublistLetrasEnviadas)} - request: ${JSON.stringify(request)}`);
         let arrayTransProc = [];
         let transacSeleccionada = false;
         let respuesta = {error: false, mensaje: ``, estado: ``, idLog: null, linkLog: null };
         try
         {
             if (!isEmpty(request.parameters.letrasenviadasdata))
             {
                 let delimiterCampos = /\u0001/;
                 let delimiterArray = /\u0002/;
                 let idProceso = request.parameters.custpage_radio;
                 let sublista = request.parameters.letrasenviadasdata.split(delimiterArray);
                 let arrFacturas = [];

                 if (!isEmpty(sublista) && sublista.length > 0)
                 {
                     if (!isEmpty(sublista) && sublista.length > 0)
                     {
                         for (let i = 0; respuesta.error == false && i < sublista.length; i++)
                         {
                             log.debug(proceso, `349. sublista${JSON.stringify(sublista)}`);

                             if (!isEmpty(sublista[i]))
                             {
                                 let columnas = sublista[i].split(delimiterCampos);

                                 if (!isEmpty(sublista) && sublista.length > 0)
                                 {
                                     let procesar = columnas[0];

                                     if (procesar == `T`)
                                     {
                                        let idInvoices = columnas[6];
                                        log.debug(proceso, `376.  i: ${i} - procesar: ${procesar} - idInvoices: ${idInvoices}`);
   
                                        if (!isEmpty(idInvoices))
                                        {
                                           let arrInvoices = idInvoices.toString().split(`,`);
                                           log.debug(proceso, `381.  i: ${i} - arrInvoices: ${arrInvoices} - arrInvoices: ${JSON.stringify(arrInvoices)}`);
   
                                           for (let j = 0; j < arrInvoices.length; j++)
                                           {
                                               arrFacturas.push(arrInvoices[j]);
                                           }
                                           log.debug(proceso, `387. i: ${i} - arrFacturas: ${arrFacturas} - arrFacturas: ${JSON.stringify(arrFacturas)}`);
                                        }
                                       
                                        log.debug(proceso, `390.  i: ${i} - arrFacturas: ${JSON.stringify(arrFacturas)}`);
                                        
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
                                 //respuesta.error = true;
                                 respuesta.error = false;
                                 respuesta.mensaje = `No se pudo Obtener el contenido de la sublista de LETRAS`;
                             }
                         }
                     }

                     if ((!transacSeleccionada) || (!respuesta.error && !transacSeleccionada) || (!respuesta.error && (isEmpty(arrayTransProc) || arrayTransProc.length == 0)))
                     {
                         respuesta.error = true;
                         respuesta.mensaje = `Información: No se selecciono ninguna transacción para procesar, por favor verifique.`;
                     }

                     if (!respuesta.error && arrayTransProc.length > 0)
                     {
                        let result = [];

                        if (arrFacturas.length > 0)
                        {
                            result = arrFacturas.filter((item,index)=>{
                                return arrFacturas.indexOf(item) === index;
                            });
                        }
                        
                         let dataComplemento = { arrFacturas: result }
                         let respuestaLog = crearLogProceso(arrayTransProc, idProceso, dataComplemento);

                         log.debug(proceso, `401. respuestaLog: ${JSON.stringify(respuestaLog)}`)
                         if (!isEmpty(respuestaLog) && !respuestaLog.error)
                         {
                             respuesta.idLog = respuestaLog.id;
                             respuesta.linkLog = respuestaLog.reclink;
                         }
                     }
                     log.debug(proceso, `408 - respuesta: ${JSON.stringify(respuesta)}`);
                 }
                 else
                 {
                     respuesta.error = true;
                     respuesta.mensaje = `No hay nada seleccionado para procesar (No se pudo obtener sublista de LETRAS)`;
                 }
             }
             else
             {
                 respuesta.error = true;
                 respuesta.mensaje = `No hay nada seleccionado para procesar (No se pudo obtener sublista de LETRAS)`;
             }
         }
         catch (excepcion)
         {
             respuesta.error = true;
             respuesta.mensaje = `Excepcion procesando informacion para actualizar transacciones - Detalle: ${JSON.stringify(excepcion)}`;
             log.error(proceso, respuesta.mensaje);
         }
         return respuesta;
     }

     let cargarLetrasEnviadas = (sublistLetrasEnviadas, request, esOneWorld) => {

         log.debug(proceso, `INICIO - Cargar Letras Enviadas`);
         let respuesta = new Object();
         respuesta.error = false;
         respuesta.mensaje = ``;

         try
         {
            let arrResults = [];
            let arrLetrasPendProc = getLetrasPendientes(request.parameters.cliente, request.parameters.fechadesde, request.parameters.fechahasta);
            log.debug(proceso,`442. arrLetrasPendProc: ${JSON.stringify(arrLetrasPendProc)}`);
            log.debug(proceso,`443. esOneWorld: ${esOneWorld} - request.parameters: ${JSON.stringify(request.parameters)}`);

            let objParameters = {};
            objParameters.subsidiaria = request.parameters.subsidiaria;
            objParameters.cliente = request.parameters.cliente;
            objParameters.moneda = request.parameters.moneda;
            objParameters.fechadesde = request.parameters.fechadesde;
            objParameters.fechahasta = request.parameters.fechahasta;
            objParameters.arrLetrasPendProc = arrLetrasPendProc;
            objParameters.esOneWorld = esOneWorld;

            arrResults = getLetras(objParameters);
            log.debug(proceso,`455. arrResults: ${JSON.stringify(arrResults)}`);

             if (arrResults.length > 0)
             {
                 let i = 0;
                 log.debug(proceso,`460. arrResults: ${JSON.stringify(arrResults)}`);

                 while (!isEmpty(arrResults) && arrResults.length > 0 && i < arrResults.length)
                 {
                     let idInterno = arrResults[i].idInterno;         
                     let fecha_emision = arrResults[i].fecha_emision;
                     let referencia = arrResults[i].referencia;
                     let importe = arrResults[i].importe;
                     let idRegLetra = arrResults[i].idRegLetra;
                     let idInvoices = arrResults[i].idInvoices;

                     if (!isEmpty(idInterno))
                     {
                         sublistLetrasEnviadas.setSublistValue({
                             id: `idinterno`,
                             line: i,
                             value: idInterno
                         });
                     }

                     if (!isEmpty(fecha_emision) && fecha_emision.length > 0)
                     {
                         sublistLetrasEnviadas.setSublistValue({
                             id: `fecha_emision`,
                             line: i,
                             value: fecha_emision
                         });
                     }

                     if (!isEmpty(referencia))
                     {
                         sublistLetrasEnviadas.setSublistValue({
                             id: `referencia`,
                             line: i,
                             value: referencia
                         });
                     }

                     if (!isEmpty(importe))
                     {
                         sublistLetrasEnviadas.setSublistValue({
                             id: `importe`,
                             line: i,
                             value: importe
                         });
                     }

                     if (!isEmpty(idRegLetra))
                     {
                         sublistLetrasEnviadas.setSublistValue({
                             id: `idregletra`,
                             line: i,
                             value: idRegLetra
                         });
                     }

                     if (!isEmpty(idInvoices))
                     {
                         sublistLetrasEnviadas.setSublistValue({
                             id: `idinvoices`,
                             line: i,
                             value: idInvoices
                         });
                     }
                     
                     i++;
                 }
             }
             else
             {
                 respuesta.error = true;
                 respuesta.mensaje = `No se encontraron transacciones de letra en estado enviada con los parametros indicados, por favor verifique.`;
                 log.audit(proceso, `FIN de buscar transacciones - No se encontraron resultados`);
             }
         }
         catch (excepcion)
         {
             respuesta.error = true;
             respuesta.mensaje = `${proceso} - Excepcion consultando transacciones de letra en estado enviada ${JSON.stringify(excepcion)}`;
             log.error(proceso, `Excepcion consultando transacciones de letra en estado enviada ${JSON.stringify(excepcion)}`);
         }

         log.debug(proceso, `FIN - Cargar Letras Enviadas`);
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

     let crearLogProceso = (arrayTransac, idProceso, dataComplemento) => {

         log.debug(proceso, `INICIO - crearLogProceso`);
         const recordType = `customrecord_ptly_letra_proc_log`;
         const idSublist = `recmachcustrecord_ptly_letra_proc_log_d_id`;
         let respuesta = { error: false, mensaje: ``, id: ``, reclink: ``};

         log.debug(proceso, `604. idProceso: ${idProceso} - arrayTransac: ${JSON.stringify(arrayTransac)} - dataComplemento: ${JSON.stringify(dataComplemento)}`);

        try
        {
            let params = getParams();
            let idProcesoParam = null;

            log.debug(proceso,`569. params: ${JSON.stringify(params)}`);

            if (!isEmpty(params) && !params.error)
            {
                const accountId = runtime.accountId;

                let recordLog = record.create({
                    type: recordType,
                    isDynamic: true,
                });

                log.debug(proceso, `580. recordLog: ${JSON.stringify(recordLog)}`);

                if (idProceso == `1`)
                    idProcesoParam = params.idProcesoAcep;

                if (idProceso == `2`)
                    idProcesoParam = params.idProcesoRech;

                recordLog.setValue({
                    fieldId: `custrecord_ptly_letra_proc_log_tipo`,
                    value: idProcesoParam
                });

                recordLog.setValue({
                    fieldId: `custrecord_ptly_letra_proc_log_estado`,
                    value: params.idEstadoProc
                });

                recordLog.setValue({
                    fieldId: `custrecord_ptly_letra_proc_log_facturas`,
                    value: dataComplemento.arrFacturas
                });

                for (let i = 0; i < arrayTransac.length; i++)
                {
                    recordLog.selectNewLine({
                        sublistId: idSublist
                    });

                    recordLog.setCurrentSublistValue({
                        sublistId: idSublist,
                        fieldId: `custrecord_ptly_letra_proc_log_d_trans`,
                        value: arrayTransac[i],
                        ignoreFieldChange: true
                    });

                    recordLog.commitLine({
                        sublistId: idSublist
                    });
                }

                let idLog = recordLog.save();

                if (!isEmpty(idLog))
                {
                    let domain = url.resolveDomain({
                        hostType: url.HostType.APPLICATION,
                        accountId: accountId
                    });

                    let output = url.resolveRecord({
                        recordType: recordType,
                        recordId: idLog,
                        isEditMode: false
                    });

                    respuesta.id = idLog;
                    respuesta.reclink = `https://${domain}${output}`;
                }
            }
            else
            {
                respuesta.error = true;
                responseObj.mensaje = `Error al cargar los parametros del script para generar registro de "Letra - Proceso Log" - Detalle: ${JSON.stringify(params)}`;
            }
        }
        catch (excepcion)
        {
            respuesta.error = true;
            respuesta.mensaje = `Excepción generando registro de "Letra - Proceso Log" -  Detalles: ${JSON.stringify(excepcion)}`;
            log.error(proceso, respuesta.mensaje);
        }
        return respuesta;
     }

     let getLetrasPendientes = (idCliente, fechadesde, fechahasta) => 
     {

        let arrayResult = [];

        try
        {
            let params = getParams();
            let arrayIdProc = [];

            log.debug(proceso,`660. params: ${JSON.stringify(params)}`);

            if (!isEmpty(params) && !params.error)
            {
                let saveSearch = search.load({
                    id: `customsearch_ptly_letra_proc_log_det`
                });

                arrayIdProc.push(params.idProcesoAcep);
                arrayIdProc.push(params.idProcesoRech);
                log.debug(proceso,`670. arrayIdProc: ${JSON.stringify(arrayIdProc)}`);

                let filtroProceso = search.createFilter({
                    name: `custrecord_ptly_letra_proc_log_tipo`,
                    join: `custrecord_ptly_letra_proc_log_d_id`,
                    operator: search.Operator.ANYOF,
                    values: arrayIdProc
                });
                saveSearch.filters.push(filtroProceso);

                let filtroCliente = search.createFilter({
                    name: `entity`,
                    join: `custrecord_ptly_letra_proc_log_d_trans`,
                    operator: search.Operator.IS,
                    values: idCliente
                });
                saveSearch.filters.push(filtroCliente);

                let filtroFromDate = search.createFilter({
                    name: `trandate`,
                    join: `custrecord_ptly_letra_proc_log_d_trans`,
                    operator: search.Operator.ONORAFTER,
                    values: fechadesde
                });
                saveSearch.filters.push(filtroFromDate);
    
                let filtroEndDate = search.createFilter({
                    name: `trandate`,
                    join: `custrecord_ptly_letra_proc_log_d_trans`,
                    operator: search.Operator.ONORBEFORE,
                    values: fechahasta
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
                    arrayResult.push(completeResultSet[i].getValue({name: resultSearch.columns[0]}));
                }
            }
            else
            {
                respuesta.error = true;
                responseObj.mensaje = `Error al cargar los parametros del script en funcion "getLetrasPendientes" - Detalle: ${JSON.stringify(params)}`;
            }
            
            return arrayResult;
        }
        catch(e)
        {
            log.error(proceso, `Excepcion en function getLetrasPendientes - Detalles: ${JSON.stringify(e)}`);
            return arrayResult;
        }
     }

     let getLetras = (objectParams) => 
     {
        log.debug(proceso,`724. objectParams: ${JSON.stringify(objectParams)}`);

        let arrayResult = [];

        try
        {
            let saveSearch = search.load({
                id: `customsearch_ptly_letras_enviada`
            });

            if (objectParams.arrLetrasPendProc.length > 0)
            {
                let filtroInternalId = search.createFilter({
                    name: `internalid`,
                    operator: search.Operator.NONEOF,
                    values: objectParams.arrLetrasPendProc
                });
                saveSearch.filters.push(filtroInternalId);
            }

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
                objTransac.idRegLetra = completeResultSet[i].getValue({name: resultSearch.columns[4]});
                objTransac.idInvoices = completeResultSet[i].getValue({name: resultSearch.columns[5]});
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

     let getParams = () => {
        
        let response = { error: false, mensaje:``, contextocrear:``, contextomodificar:`` };
        
        try {
            let currScript = runtime.getCurrentScript();
            response.idEstadoProc = currScript.getParameter(`custscript_ptly_acep_rech_letra_cli_sl_e`);
            response.idProcesoAcep = currScript.getParameter(`custscript_ptly_acep_rech_letra_cli_pa`);
            response.idProcesoRech = currScript.getParameter(`custscript_ptly_acep_rech_letra_cli_pr`);
        } catch (e) {
            response.error = true;
            response.mensaje = `Netsuite Error - Excepción: ${JSON.stringify(e)}`;
        }

        return response;
    }

     return {
         onRequest: onRequest
     };
 });