/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 * @NModuleScope SameAccount
 */

 define([`N/ui/serverWidget`, `N/runtime`, `N/format`, `N/url`, `N/record`, `N/search`],

 function(serverWidget, runtime, format, url, record, search) {

     const proceso = `PTLY - Letras Descuento (SL)`;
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
                 title: `Letras en Descuento`
             });

             form.clientScriptModulePath = `./PTLY - Letras Canje Descuento (CL).js`

             form.addFieldGroup({
                 id: `filtros`,
                 label: `Criterios de búsqueda`
             });

             form.addFieldGroup({
                id: `filtros2`,
                label: `Criterios de proceso`
            });

            form.addFieldGroup({
                id: `filtros3`,
                label: `Datos Transacción`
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

            //TRANSACCION - FILTRO
            let transaccion = form.addField({
                id: `transaccion`,
                type: serverWidget.FieldType.TEXT,
                label: `Transacción`,
                container: `filtros`
            });

            let opcion2 = form.addField({
                id: `custpage_radio`,
                label: `Letras en Validación Banco`,
                type: serverWidget.FieldType.RADIO,
                source: `2`,
                container: `filtros2`
            });

            let opcion3 = form.addField({
                id: `custpage_radio`,
                label: `Letras en Descuento`,
                type: serverWidget.FieldType.RADIO,
                source: `3`,
                container: `filtros2`
            });

            let fechaCanje = form.addField({
                id: `fechacanje`,
                type: serverWidget.FieldType.DATE,
                label: `Fecha`,
                container: `filtros3`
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
                 fechaCanje.defaultValue = fechaLocalDate;
                 opcion2.defaultValue = `2`;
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

                 if (!isEmpty(context.request.parameters.fechacanje))
                 {
                     fechaCanje.defaultValue = context.request.parameters.fechacanje;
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

             if (!isEmpty(context.request.parameters.custpage_radio))
             {
                if(context.request.parameters.custpage_radio==2)
                {
                    opcion2.defaultValue = `2`;
                }
                else
                {
                    if(context.request.parameters.custpage_radio==3)
                        opcion2.defaultValue = `3`;
                }
             }

             if (!isEmpty(context.request.parameters.transaccion))
             {
                transaccion.defaultValue = context.request.parameters.transaccion;
             }

             moneda.isMandatory = true;
             fechaDesde.isMandatory = true;
             fechaHasta.isMandatory = true;
             fechaCanje.isMandatory = true;
             
             if (esOneWorld)
                 subsidiaria.isMandatory   = true;

             //INICIO - SUBLISTA LETRAS ENVIADAS
             let sublistLetras = form.addSublist({
                 id: `letras`,
                 type: serverWidget.SublistType.LIST,
                 label: `Letras Enviadas`,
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
                id: `cliente`,
                label: `Cliente`,
                type: serverWidget.FieldType.TEXT,
            }).updateDisplayType({
                displayType: serverWidget.FieldDisplayType.DISABLED
            });

            sublistLetras.addField({
                id: `clienteid`,
                label: `Cliente ID`,
                type: serverWidget.FieldType.TEXT,
            }).updateDisplayType({
                displayType: serverWidget.FieldDisplayType.HIDDEN
            });

             sublistLetras.addField({
                 id: `importe`,
                 label: `Importe`,
                 type: serverWidget.FieldType.CURRENCY,
             }).updateDisplayType({
                 displayType: serverWidget.FieldDisplayType.DISABLED
             });

             sublistLetras.addField({
                id: `idregletra`,
                label: `ID Reg Letra`,
                type: serverWidget.FieldType.TEXT,
            }).updateDisplayType({
                displayType: serverWidget.FieldDisplayType.HIDDEN
            });

            sublistLetras.addField({
                id: `idinvoices`,
                label: `ID Invoices`,
                type: serverWidget.FieldType.TEXT,
            }).updateDisplayType({
                displayType: serverWidget.FieldDisplayType.HIDDEN
            });

             sublistLetras.addMarkAllButtons();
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
                 log.debug(proceso, `328. sAccion : ${sAccion}`);

                 switch (sAccion)
                 {
                     case `PROCESAR`:
                         let mensaje = ``;

                         resultado = procesarInfoLogProc(sublistLetras, context.request);
                         log.debug(proceso,`336. resultado: ${JSON.stringify(resultado)}`)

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
                         let accion = context.request.parameters.custpage_radio;
                         log.debug(proceso, `355. accion: ${accion}`);
                         
                        resultado = cargarLetras(sublistLetras, context.request, accion, esOneWorld);

                         log.debug(proceso, `360. resultado: ${JSON.stringify(resultado)}`);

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

     let procesarInfoLogProc = (sublistLetras, request) =>
     {    
         log.debug(proceso, `382. sublistLetras: ${JSON.stringify(sublistLetras)} - request: ${JSON.stringify(request)}`);
         let arrayTransProc = [];
         let transacSeleccionada = false;
         let respuesta = {error: false, mensaje: ``, estado: ``, idLog: null, linkLog: null };
         try
         {
             if (!isEmpty(request.parameters.letrasdata))
             {
                 let delimiterCampos = /\u0001/;
                 let delimiterArray = /\u0002/;
                 let idProceso = request.parameters.custpage_radio;
                 let fechaCanje = request.parameters.fechacanje;
                 let sublista = request.parameters.letrasdata.split(delimiterArray);
                 let arrFacturas = [];

                 if (!isEmpty(sublista) && sublista.length > 0)
                 {
                     if (!isEmpty(sublista) && sublista.length > 0)
                     {
                         for (let i = 0; respuesta.error == false && i < sublista.length; i++)
                         {
                             log.debug(proceso, `403. sublista${JSON.stringify(sublista)}`);

                             if (!isEmpty(sublista[i]))
                             {
                                 let columnas = sublista[i].split(delimiterCampos);

                                 if (!isEmpty(sublista) && sublista.length > 0)
                                 {
                                     let procesar = columnas[0];

                                     if (procesar == `T`)
                                     {
                                        let idInvoices = columnas[8];
                                        log.debug(proceso, `413.  i: ${i} - procesar: ${procesar} - idInvoices: ${idInvoices}`);
   
                                        if (!isEmpty(idInvoices))
                                        {
                                           let arrInvoices = idInvoices.toString().split(`,`);
                                           log.debug(proceso, `418.  i: ${i} - arrInvoices: ${arrInvoices} - arrInvoices: ${JSON.stringify(arrInvoices)}`);
   
                                           for (let j = 0; j < arrInvoices.length; j++)
                                           {
                                               arrFacturas.push(arrInvoices[j]);
                                           }
                                           log.debug(proceso, `424. i: ${i} - arrFacturas: ${arrFacturas} - arrFacturas: ${JSON.stringify(arrFacturas)}`);
                                        }
                                       
                                        log.debug(proceso, `427.  i: ${i} - arrFacturas: ${JSON.stringify(arrFacturas)}`);
                                        
                                        let idInternoTransac = columnas[1];
                                         transacSeleccionada = true;

                                         if(!isEmpty(idInternoTransac))
                                         {
                                             arrayTransProc.push(idInternoTransac);
                                             log.debug(proceso, `437.  i: ${i} - arrayTransProc: ${JSON.stringify(arrayTransProc)}`);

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
                        
                         let dataComplemento = { fechaCanje: fechaCanje, arrFacturas: result }
                         let respuestaLog = crearLogProceso(arrayTransProc, idProceso, dataComplemento);

                         log.debug(proceso, `482. respuestaLog: ${JSON.stringify(respuestaLog)}`)
                         if (!isEmpty(respuestaLog) && !respuestaLog.error)
                         {
                             respuesta.idLog = respuestaLog.id;
                             respuesta.linkLog = respuestaLog.reclink;
                         }
                     }
                     log.debug(proceso, `489 - respuesta: ${JSON.stringify(respuesta)}`);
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

     let cargarLetras = (sublistLetras, request, accion, esOneWorld) => {

         log.debug(proceso, `INICIO - Cargar Letras Enviadas`);
         let respuesta = new Object();
         respuesta.error = false;
         respuesta.mensaje = ``;

         try
         {
            let arrResults = [];
            let arrLetrasPendProc = getLetrasPendientes(accion, request.parameters.cliente, request.parameters.fechadesde, request.parameters.fechahasta);
            log.debug(proceso,`523. accion: ${accion} - arrLetrasPendProc: ${JSON.stringify(arrLetrasPendProc)}`);
            log.debug(proceso,`524. esOneWorld: ${esOneWorld} - request.parameters: ${JSON.stringify(request.parameters)}`);

            let objParameters = {};

            if (esOneWorld)
                objParameters.subsidiaria = request.parameters.subsidiaria;

            objParameters.cliente = request.parameters.cliente;
            objParameters.moneda = request.parameters.moneda;
            objParameters.fechadesde = request.parameters.fechadesde;
            objParameters.fechahasta = request.parameters.fechahasta;
            objParameters.arrLetrasPendProc = arrLetrasPendProc;
            objParameters.esOneWorld = esOneWorld;
            //objParameters.letraRef = request.parameters.letraref;
            objParameters.transactionRef = request.parameters.transaccion;

            arrResults = getLetras(objParameters, accion);
            log.debug(proceso,`536. arrResults: ${JSON.stringify(arrResults)}`);

             if (arrResults.length > 0)
             {
                 let i = 0;
                 log.debug(proceso,`541. arrResults: ${JSON.stringify(arrResults)}`);

                 while (!isEmpty(arrResults) && arrResults.length > 0 && i < arrResults.length)
                 {
                     let idInterno = arrResults[i].idInterno;         
                     let fecha_emision = arrResults[i].fecha_emision;
                     let referencia = arrResults[i].referencia;
                     let importe = arrResults[i].importe;
                     let idRegLetra = arrResults[i].idRegLetra;
                     let idInvoices = arrResults[i].idInvoices;
                     let cliente = arrResults[i].cliente;
                     let clienteId = arrResults[i].clienteId;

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

                     if (!isEmpty(cliente))
                     {
                         sublistLetras.setSublistValue({
                             id: `cliente`,
                             line: i,
                             value: cliente
                         });
                     }

                     if (!isEmpty(clienteId))
                     {
                         sublistLetras.setSublistValue({
                             id: `clienteid`,
                             line: i,
                             value: clienteId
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

                     if (!isEmpty(idRegLetra))
                     {
                         sublistLetras.setSublistValue({
                             id: `idregletra`,
                             line: i,
                             value: idRegLetra
                         });
                     }

                     if (!isEmpty(idInvoices))
                     {
                         sublistLetras.setSublistValue({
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

         log.debug(proceso, `664. idProceso: ${idProceso} - arrayTransac: ${JSON.stringify(arrayTransac)} - dataComplemento: ${JSON.stringify(dataComplemento)}`);

        try
        {
            let params = getParams();
            let idProcesoParam = null;

            log.debug(proceso,`672. params: ${JSON.stringify(params)}`);

            if (!isEmpty(params) && !params.error)
            {
                const accountId = runtime.accountId;
                //let letraref = false;
                let recordLog = record.create({
                    type: recordType,
                    isDynamic: true,
                });

                log.debug(proceso, `683. recordLog: ${JSON.stringify(recordLog)}`);

                if (idProceso == `2`)
                    idProcesoParam = params.idProcesoValBanco;

                if (idProceso == `3`)
                    idProcesoParam = params.idProcesoDescto;

                recordLog.setValue({
                    fieldId: `custrecord_ptly_letra_proc_log_tipo`,
                    value: idProcesoParam
                });

                recordLog.setValue({
                    fieldId: `custrecord_ptly_letra_proc_log_estado`,
                    value: params.idEstadoProc
                });

                recordLog.setValue({
                    fieldId: `custrecord_ptly_letra_proc_log_fecha`,
                    value: format.parse({value:dataComplemento.fechaCanje, type: format.Type.DATE})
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

     let getLetrasPendientes = (accion, idCliente, fechadesde, fechahasta) => 
     {

        let arrayResult = [];

        try
        {
            let params = getParams();
            let arrayIdProc = [];

            log.debug(proceso,`775. accion: ${accion} - params: ${JSON.stringify(params)}`);

            if (!isEmpty(params) && !params.error)
            {
                let saveSearch = search.load({
                    id: `customsearch_ptly_letra_proc_log_det`
                });

                if (accion == 2)
                    arrayIdProc.push(params.idProcesoValBanco);

                if (accion == 3)
                    arrayIdProc.push(params.idProcesoDescto);

                log.debug(proceso,`792. arrayIdProc: ${JSON.stringify(arrayIdProc)}`);

                let filtroProceso = search.createFilter({
                    name: `custrecord_ptly_letra_proc_log_tipo`,
                    join: `custrecord_ptly_letra_proc_log_d_id`,
                    operator: search.Operator.ANYOF,
                    values: arrayIdProc
                });
                saveSearch.filters.push(filtroProceso);

                if (!isEmpty(idCliente))
                {
                    let filtroCliente = search.createFilter({
                        name: `entity`,
                        join: `custrecord_ptly_letra_proc_log_d_trans`,
                        operator: search.Operator.IS,
                        values: idCliente
                    });
                    saveSearch.filters.push(filtroCliente);
                }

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

     let getLetras = (objectParams, accion) => 
     {
        log.debug(proceso,`846. accion: ${accion} - objectParams: ${JSON.stringify(objectParams)}`);

        let arrayResult = [];

        try
        {
            let idSS = ``;

            if (accion == 2)
                idSS = `customsearch_ptly_letras_acep_bco`;

            if (accion == 3)
                idSS = `customsearch_ptly_letras_val_bco`;

            let saveSearch = search.load({
                id: idSS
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

            if (!isEmpty(objectParams.cliente))
            {
                let filtroCustomer = search.createFilter({
                    name: `entity`,
                    operator: search.Operator.IS,
                    values: objectParams.cliente
                });
                saveSearch.filters.push(filtroCustomer);
            }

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

            if (!isEmpty(objectParams.transactionRef))
            {
                let filtroRef = search.createFilter({
                    name: `tranid`,
                    operator: search.Operator.CONTAINS,
                    values: objectParams.transactionRef
                });
                saveSearch.filters.push(filtroRef);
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
                let objTransac = new Object();
                objTransac.idInterno = completeResultSet[i].getValue({name: resultSearch.columns[0]});
                objTransac.fecha_emision = completeResultSet[i].getValue({name: resultSearch.columns[1]});
                objTransac.referencia = completeResultSet[i].getValue({name: resultSearch.columns[2]});
                objTransac.importe = completeResultSet[i].getValue({name: resultSearch.columns[3]});

                /*if (accion == 1)
                {
                    objTransac.idRegLetra = completeResultSet[i].getValue({name: resultSearch.columns[12]});
                    objTransac.idInvoices = completeResultSet[i].getValue({name: resultSearch.columns[13]});
                    arrayResult.push(objTransac);
                }*/

                if (accion == 2 || accion == 3)
                {
                    objTransac.idRegLetra = completeResultSet[i].getValue({name: resultSearch.columns[4]});
                    objTransac.idInvoices = completeResultSet[i].getValue({name: resultSearch.columns[5]});
                    //arrayResult.push(objTransac);
                }

                if (accion == 2)
                {
                    objTransac.cliente = completeResultSet[i].getValue({name: resultSearch.columns[16]});
                    objTransac.clienteId = completeResultSet[i].getValue({name: resultSearch.columns[17]});
                    arrayResult.push(objTransac);
                }

                if (accion == 3)
                {
                    objTransac.cliente = completeResultSet[i].getValue({name: resultSearch.columns[13]});
                    objTransac.clienteId = completeResultSet[i].getValue({name: resultSearch.columns[14]});
                    arrayResult.push(objTransac);
                }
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
            response.idEstadoProc = currScript.getParameter(`custscript_ptly_letra_desc_sl_1`);
            response.idProcesoValBanco = currScript.getParameter(`custscript_ptly_letra_desc_sl_2`);
            response.idProcesoDescto = currScript.getParameter(`custscript_ptly_letra_desc_sl_3`);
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