/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 * @NModuleScope SameAccount
 */

 define([`N/ui/serverWidget`, `N/runtime`, `N/format`, `N/url`, `N/record`, `N/search`],

 function(serverWidget, runtime, format, url, record, search) {

     const proceso = `PTLY - Aceptacion Banco (SL)`;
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
             //Antes: Aceptación Banco
             let form = serverWidget.createForm({
                 title: `En Cobranza / En Descuento`
             });

             form.clientScriptModulePath = `./PTLY - Aceptacion Banco (CL).js`

             form.addFieldGroup({
                 id: `filtros`,
                 label: `Criterios de búsqueda`
             });

             form.addFieldGroup({
                 id: `filtros2`,
                 label: `Datos Transacción`
             });

             form.addTab({
                 id: `tabdetalle`,
                 label: `Detalle`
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

            //TRANSACCION - FILTRO
            let transaccion = form.addField({
                id: `transaccion`,
                type: serverWidget.FieldType.TEXT,
                label: `Transacción`,
                container: `filtros`
            });

            //NRO PLANILLA - FILTRO
            let nroplanilla = form.addField({
                id: `nroplanilla`,
                type: serverWidget.FieldType.TEXT,
                label: `Número Planilla`,
                container: `filtros`
            });

            let fechaAceptacion = form.addField({
                 id: `fechaaceptacion`,
                 type: serverWidget.FieldType.DATE,
                 label: `Fecha Aceptación`,
                 container: `filtros2`
            });

            let operacion = form.addField({
                id: `operacion`,
                type: serverWidget.FieldType.SELECT,
                label: `Operación`,
                container: `filtros2`
            });

            operacion.addSelectOption({
                value : `F`,
                text : `En Cobranza`
            });
        
            operacion.addSelectOption({
                value : `H`,
                text : `En Descuento`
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
                 fechaAceptacion.defaultValue = fechaLocalDate;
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

                 if (!isEmpty(context.request.parameters.fechaaceptacion))
                 {
                    fechaAceptacion.defaultValue = context.request.parameters.fechaaceptacion;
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

             if (!isEmpty(context.request.parameters.transaccion))
             {
                transaccion.defaultValue = context.request.parameters.transaccion;
             }

             if (!isEmpty(context.request.parameters.operacion))
             {
                operacion.defaultValue = context.request.parameters.operacion;
             }

             if (!isEmpty(context.request.parameters.nroplanilla))
             {
                nroplanilla.defaultValue = context.request.parameters.nroplanilla;
             }

             //cliente.isMandatory = true;
             moneda.isMandatory = true;
             fechaDesde.isMandatory = true;
             fechaHasta.isMandatory = true;
             fechaAceptacion.isMandatory = true;
             operacion.isMandatory = true;
             nroplanilla.isMandatory = true;
             if (esOneWorld)
                 subsidiaria.isMandatory   = true;

             //INICIO - SUBLISTA LETRAS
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
                displayType: serverWidget.FieldDisplayType.DISABLED
            });

             sublistLetras.addMarkAllButtons();
             //FIN - SUBLISTA LETRAS

             form.addSubmitButton({
                 label: `Buscar transacciones`
             });

             form.addButton({
                 id: `custpage_btgenoc`,
                 label: `Procesar`,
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
                 log.debug(proceso, `343. sAccion : ${sAccion}`);

                 switch (sAccion)
                 {
                     case `PROCESAR`:
                         let mensaje = ``;

                         resultado = procesarInfoLogProc(sublistLetras, context.request);
                         log.debug(proceso,`351. resultado: ${JSON.stringify(resultado)}`)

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
                         
                         resultado = cargarLetras(sublistLetras, context.request, esOneWorld);

                         log.debug(proceso, `372. resultado: ${JSON.stringify(resultado)}`);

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

     let procesarInfoLogProc = (sublistLetras, request) =>
     {    
         log.debug(proceso, `394. sublistLetras: ${JSON.stringify(sublistLetras)} - request: ${JSON.stringify(request)}`);
         let arrayTransProc = [];
         let transacSeleccionada = false;
         let respuesta = {error: false, mensaje: ``, estado: ``, idLog: null, linkLog: null };
         try
         {
             if (!isEmpty(request.parameters.letrasdata))
             {
                 let delimiterCampos = /\u0001/;
                 let delimiterArray = /\u0002/;
                 let fechaAceptacion = request.parameters.fechaaceptacion;
                 let operacion = request.parameters.operacion;
                 let sublista = request.parameters.letrasdata.split(delimiterArray);
                 log.debug(proceso, `407. request.parameters.letrasdata: ${JSON.stringify(request.parameters.letrasdata)}`);

                 if (!isEmpty(sublista) && sublista.length > 0)
                 {
                     if (!isEmpty(sublista) && sublista.length > 0)
                     {
                         for (let i = 0; respuesta.error == false && i < sublista.length; i++)
                         {
                             log.debug(proceso, `415. sublista${JSON.stringify(sublista)}`);

                             if (!isEmpty(sublista[i]))
                             {
                                log.debug(proceso, `419. sublista[${i}]: ${JSON.stringify(sublista[i])}`);
                                 let columnas = sublista[i].split(delimiterCampos);

                                 if (!isEmpty(sublista) && sublista.length > 0)
                                 {
                                    let procesar = columnas[0];

                                     if (procesar == `T`)
                                     {
                                        let arrFacturas = [];
                                        let idInvoices = columnas[8];
                                        log.debug(proceso, `430.  i: ${i} - procesar: ${procesar} - idInvoices: ${idInvoices}`);
    
                                        if (!isEmpty(idInvoices))
                                        {
                                           let arrInvoices = idInvoices.toString().split(`,`);
                                           log.debug(proceso, `435.  i: ${i} - arrInvoices: ${arrInvoices} - arrInvoices: ${JSON.stringify(arrInvoices)}`);
    
                                           for (let j = 0; j < arrInvoices.length; j++)
                                           {
                                               arrFacturas.push(arrInvoices[j]);
                                           }
                                           log.debug(proceso, `441. i: ${i} - arrFacturas: ${arrFacturas} - arrFacturas: ${JSON.stringify(arrFacturas)}`);
                                        }
    
                                        log.debug(proceso, `444.  i: ${i} - arrFacturas: ${JSON.stringify(arrFacturas)}`);

                                        transacSeleccionada = true;
                                        let idCliente = columnas[5];
                                        let idTransaccion = columnas[1];
                                         
                                        if(!isEmpty(idCliente) && !isEmpty(idTransaccion))
                                        {
                                            if (arrayTransProc.length == 0)
                                            {
                                                let arrayAux = [idTransaccion];
                                                let result = [];
                                                if (arrFacturas.length > 0)
                                                {
                                                    //SE REMUEVEN LOS DUPLICADOS
                                                    result = arrFacturas.filter((item,index)=>{
                                                        return arrFacturas.indexOf(item) === index;
                                                    });
                                                }
                                                arrayTransProc.push({ idCliente: idCliente, arrayLetras: arrayAux, arrayFacturas: result });
                                                log.debug(proceso, `464.  indice: ${i} - arrayTransProc: ${JSON.stringify(arrayTransProc)}`);
                                            }
                                            else
                                            {
                                                let indice = arrayTransProc.findIndex(element => element.idCliente == idCliente);
    
                                                if (indice != -1)//ENCONTRADO
                                                {
                                                    let result = [];
                                                    //ARREGLO DE LETRAS
                                                    let arrayAuxLt = arrayTransProc[indice].arrayLetras;
                                                    arrayAuxLt.push(idTransaccion);
                                                    arrayTransProc[indice].arrayLetras = arrayAuxLt;

                                                    //ARREGLO DE FACTURAS
                                                    let arrayAuxFc = arrayTransProc[indice].arrayFacturas;
                                                    for (let j = 0; j < arrFacturas.length; j++)
                                                    {
                                                        arrayAuxFc.push(arrFacturas[j]);
                                                    }

                                                    if (arrayAuxFc.length > 0)
                                                    {
                                                        //SE REMUEVEN LOS DUPLICADOS
                                                        result = arrayAuxFc.filter((item,index)=>{
                                                            return arrayAuxFc.indexOf(item) === index;
                                                        });
                                                    }

                                                    arrayTransProc[indice].arrayFacturas = result;

                                                    log.debug(proceso, `495.  indice: ${i} - arrayTransProc: ${JSON.stringify(arrayTransProc)}`);
                                                }
                                                else//NO ENCONTRADO
                                                {
                                                    let arrayAux = [idTransaccion];
                                                    let result = [];

                                                    if (arrFacturas.length > 0)
                                                    {
                                                        //SE REMUEVEN LOS DUPLICADOS
                                                        result = arrFacturas.filter((item,index)=>{
                                                            return arrFacturas.indexOf(item) === index;
                                                        });
                                                    }
                                                    arrayTransProc.push({ idCliente: idCliente, arrayLetras: arrayAux, arrayFacturas: result });
                                                    log.debug(proceso, `510.  indice: ${i} - arrayTransProc: ${JSON.stringify(arrayTransProc)}`);
                                                }
                                            }
                                        }
                                        else
                                        {
                                            if (isEmpty(idTransaccion))
                                            {
                                                respuesta.error = true;
                                                respuesta.mensaje = `No se pudo Obtener el ID Interno de la transacción de LETRAS`;
                                            }
                                            else
                                            {
                                                if (isEmpty(idCliente))
                                                {
                                                    respuesta.error = true;
                                                    respuesta.mensaje = `No se pudo Obtener el ID Interno del cliente de LETRAS`;
                                                }
                                            }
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

                     if ((!transacSeleccionada) || (!respuesta.error && !transacSeleccionada) || (!respuesta.error && arrayTransProc.length == 0))
                     {
                         respuesta.error = true;
                         respuesta.mensaje = `Información: No se selecciono ninguna transacción para procesar, por favor verifique.`;
                     }

                     if (!respuesta.error && arrayTransProc.length > 0)
                     {
                         let dataComplemento = { fechaAceptacion: fechaAceptacion, operacion: operacion }
                         let respuestaLog = crearLogProceso(arrayTransProc, dataComplemento);

                         log.debug(proceso, `558. respuestaLog: ${JSON.stringify(respuestaLog)}`)
                         if (!isEmpty(respuestaLog) && !respuestaLog.error)
                         {
                            const accountId = runtime.accountId;
                            let domain = url.resolveDomain({
                                hostType: url.HostType.APPLICATION,
                                accountId: accountId
                            });
                            log.debug(proceso,`566. domain: ${domain}`);
    
                            let trans_savedsearch = respuestaLog.idSaveSearchView;            
                            let urlAddress = url.resolveTaskLink(`LIST_SEARCHRESULTS`, {
                                'searchid': trans_savedsearch, 
                                'Custom_INTERNALID': respuestaLog.internalIds
                            });
    
                            log.debug(proceso,`574. urlAddress: ${urlAddress}`);
                            let urlLink = `https://${domain}${urlAddress}`;
    
                            log.debug(proceso,`577. urlExplorer: ${urlLink}`);
                             respuesta.idLog = respuestaLog.id;
                             respuesta.linkLog = urlLink;
                         }
                     }
                     log.debug(proceso, `582. respuesta: ${JSON.stringify(respuesta)}`);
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
             respuesta.mensaje = `Excepcion procesando informacion para actualizar transacciones - Detalle: ${JSON.stringify(excepcion)}`;
             log.error(proceso, respuesta.mensaje);
         }
         return respuesta;
     }

     let cargarLetras = (sublistLetras, request, esOneWorld) => {

         log.debug(proceso, `INICIO - Cargar Letras`);
         let respuesta = new Object();
         respuesta.error = false;
         respuesta.mensaje = ``;

         try
         {
            let arrResults = [];
            let arrLetrasPendProc = getLetrasPendientes(request.parameters.cliente, request.parameters.fechadesde, request.parameters.fechahasta);
            log.debug(proceso,`616. arrLetrasPendProc: ${JSON.stringify(arrLetrasPendProc)}`);
            log.debug(proceso,`617. esOneWorld: ${esOneWorld} - request.parameters: ${JSON.stringify(request.parameters)}`);

            let objParameters = {};
            objParameters.subsidiaria = request.parameters.subsidiaria;
            objParameters.cliente = request.parameters.cliente;
            objParameters.moneda = request.parameters.moneda;
            objParameters.fechadesde = request.parameters.fechadesde;
            objParameters.fechahasta = request.parameters.fechahasta;
            objParameters.arrLetrasPendProc = arrLetrasPendProc;
            objParameters.esOneWorld = esOneWorld;
            objParameters.transactionRef = request.parameters.transaccion;
            objParameters.nroPlanilla = request.parameters.nroplanilla;

            arrResults = getLetras(objParameters);
            log.debug(proceso,`631. arrResults: ${JSON.stringify(arrResults)}`);

             if (arrResults.length > 0)
             {
                 let i = 0;
                 log.debug(proceso,`636. arrResults: ${JSON.stringify(arrResults)}`);

                 while (!isEmpty(arrResults) && arrResults.length > 0 && i < arrResults.length)
                 {
                     let idInterno = arrResults[i].idInterno;         
                     let fecha_emision = arrResults[i].fecha_emision;
                     let referencia = arrResults[i].referencia;
                     let cliente = arrResults[i].cliente;
                     let clienteId = arrResults[i].clienteId;
                     let importe = arrResults[i].importe;
                     let idRegLetra = arrResults[i].idRegLetra;
                     let idInvoices = arrResults[i].idInvoices;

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
                 respuesta.mensaje = `No se encontraron transacciones con los parametros indicados, por favor verifique.`;
                 log.audit(proceso, `FIN de buscar transacciones - No se encontraron resultados`);
             }
         }
         catch (excepcion)
         {
             respuesta.error = true;
             respuesta.mensaje = `${proceso} - Excepcion consultando transacciones de letra - Detalles: ${JSON.stringify(excepcion)}`;
             log.error(proceso, `Excepcion consultando transacciones de letra - Detalles: ${JSON.stringify(excepcion)}`);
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

     let crearLogProceso = (arrayTransac, dataComplemento) => {

         log.debug(proceso, `INICIO - crearLogProceso`);
         const recordType = `customrecord_ptly_letra_proc_log`;
         const idSublist = `recmachcustrecord_ptly_letra_proc_log_d_id`;
         let respuesta = { error: false, mensaje: ``, internalIds: ``, idSaveSearchView: null };
         let internalIds = ``;

         log.debug(proceso, `779. arrayTransac: ${JSON.stringify(arrayTransac)} - dataComplemento: ${JSON.stringify(dataComplemento)}`);

        try
        {
            let params = getParams();

            log.debug(proceso,`785. params: ${JSON.stringify(params)}`);

            if (!isEmpty(params) && !params.error)
            {
                const script = runtime.getCurrentScript();
                log.audit(proceso, `790. Remaining usage: ${script.getRemainingUsage()} - time ${new Date()}`);
                //985 UNIDADES APROXIMADAMENTE ANTES DE ENTRAR AL FOR
                for (let j = 0; j < arrayTransac.length; j++)
                {
                    log.audit(proceso, `793. Indice: ${j} - Remaining usage: ${script.getRemainingUsage()} - time ${new Date()}`);
                    let recordLog = record.create({
                        type: recordType,
                        isDynamic: true,
                    });

                    log.debug(proceso, `796. recordLog: ${JSON.stringify(recordLog)}`);

                    recordLog.setValue({
                        fieldId: `custrecord_ptly_letra_proc_log_tipo`,
                        value: params.idProceso
                    });

                    recordLog.setValue({
                        fieldId: `custrecord_ptly_letra_proc_log_estado`,
                        value: params.idEstadoProc
                    });

                    recordLog.setValue({
                        fieldId: `custrecord_ptly_letra_proc_log_fecha`,
                        value: format.parse({value:dataComplemento.fechaAceptacion, type: format.Type.DATE})
                    });

                    recordLog.setValue({
                        fieldId: `custrecord_ptly_letra_proc_log_facturas`,
                        value: arrayTransac[j].arrayFacturas
                    });

                    recordLog.setValue({
                        fieldId: `custrecord_ptly_letra_proc_log_id_sta_nl`,
                        value: dataComplemento.operacion
                    });

                    let arrayLetras = arrayTransac[j].arrayLetras;
                    for (let i = 0; i < arrayLetras.length; i++)
                    {
                        recordLog.selectNewLine({
                            sublistId: idSublist
                        });

                        recordLog.setCurrentSublistValue({
                            sublistId: idSublist,
                            fieldId: `custrecord_ptly_letra_proc_log_d_trans`,
                            value: arrayLetras[i],
                            ignoreFieldChange: true
                        });

                        recordLog.commitLine({
                            sublistId: idSublist
                        });
                    }

                    let idLog = recordLog.save();

                    if (!isEmpty(idLog))
                    {
                        log.audit(proceso, `849. Indice: ${j} - Remaining usage: ${script.getRemainingUsage()} - time ${new Date()}`);
                        internalIds += `${idLog}`;
                        log.debug(proceso,`847. Indice: ${j} - internalIds: ${internalIds}`);
                        //SE CONSUMEN 6 UNIDADES POR LA CREACION DE CADA REGISTRO, ESTO QUIERE DECIR QUE EN TEORIA SE PUEDE CREAR 160 REGISTROS
                    }
                }
                respuesta.internalIds = internalIds;
                respuesta.idSaveSearchView = params.idSaveSearchView;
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

            log.debug(proceso,`876. params: ${JSON.stringify(params)}`);

            if (!isEmpty(params) && !params.error)
            {
                let saveSearch = search.load({
                    id: `customsearch_ptly_letra_proc_log_det`
                });

                let filtroProceso = search.createFilter({
                    name: `custrecord_ptly_letra_proc_log_tipo`,
                    join: `custrecord_ptly_letra_proc_log_d_id`,
                    operator: search.Operator.IS,
                    values: params.idProceso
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

     let getLetras = (objectParams) => 
     {
        log.debug(proceso,`970. objectParams: ${JSON.stringify(objectParams)}`);

        let arrayResult = [];

        try
        {
            let saveSearch = search.load({
                id: `customsearch_ptly_letras_env_bco`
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

            let filtroNroPlanilla = search.createFilter({
                name: `custbody_ns_num_planilla_letra`,
                operator: search.Operator.IS,
                values: objectParams.nroPlanilla
            });
            saveSearch.filters.push(filtroNroPlanilla);
    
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
                objTransac.cliente = completeResultSet[i].getValue({name: resultSearch.columns[14]});
                objTransac.clienteId = completeResultSet[i].getValue({name: resultSearch.columns[15]});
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
            response.idEstadoProc = currScript.getParameter(`custscript_ptly_acep_banco_sl_1`);
            response.idProceso = currScript.getParameter(`custscript_ptly_acep_banco_sl_2`);
            response.idSaveSearchView = currScript.getParameter(`custscript_ptly_acep_banco_sl_3`);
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