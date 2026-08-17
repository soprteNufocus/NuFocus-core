/**
 * @NApiVersion 2.1
 * @NScriptType workflowactionscript
 */
define([`N/search`, `N/url`, `N/https`],

function (search, url, https) {
  
   let nameProcess = `PTLY - Letras PP Vendor Payment (WF)`; //Process name for LOGS

   /**
    * Definition of the Suitelet script trigger point.
    *
    * @param {Object} scriptContext
    * @param {Record} scriptContext.newRecord - New recordTransac
    * @param {Record} scriptContext.oldRecord - Old recordTransac
    * @Since 2016.1
    */
   function onAction(scriptContext) {

       log.audit(nameProcess, `onAction - INICIO del proceso`);

       try
       {
           const idSublistC = `apply`;
           const recordTransac = scriptContext.newRecord;
           const recId = recordTransac.id;
           const context = scriptContext.type;

           log.debug(nameProcess,`30. recId: ${recId} - context: ${context}`);

               const idSublistRetDet = `recmachcustrecord_ptly_letra_pp_ret_id_trans`;
               let arrTransacciones = [];
               let arrTransPagar = [];
               let arrRetenciones = [];
               let esOneworld = false;
               let subsidiary = null;
               let config = getConfig();
               let configModule = [];
               let sub_ar = false;
               let contadorRetenciones = 0;
               let configLetrasCompras = false;
               let totalSinDetraccion = 0.00;
               let totalSinDetraccionSoles = 0.00;
               let totalFacturaSinDetraccion = 0.00;
               let totalFacturaSinDetraccionSoles = 0.00;
               log.debug(nameProcess,`47. config: ${JSON.stringify(config)} - configModule: ${JSON.stringify(configModule)}`);

               //SUBSIDIARIA
               subsidiary = recordTransac.getValue({
                   fieldId: `subsidiary`
               });

               //TOTAL
               let total = recordTransac.getValue({
                   fieldId: `total`
               });

               //TIPO DE CAMBIO
               let exchangeRate = recordTransac.getValue({
                   fieldId: `exchangerate`
               });

               log.debug(nameProcess,`64. subsidiary: ${subsidiary} - total: ${total} - exchangeRate: ${exchangeRate}`);
               //SI EL CAMPO SUBSIDIARIA TIENE VALOR
               if (!isEmpty(subsidiary))
               {
                   let result = config.filter(element => element.idSubsidiaria == subsidiary);
                   if (result.length > 0)
                   {
                       esOneworld = result[0].esOneworld;
                       configModule = result;
                   }
               }
               else
               {
                   configModule = config;
               }
               log.debug(nameProcess,`79. configModule: ${JSON.stringify(configModule)} - esOneworld: ${esOneworld}`);

               if (configModule.length > 0)
               {
                   if (configModule[0].habLetrasCpras)
                   {
                       configLetrasCompras = configModule[0].habLetrasCpras;
                   }
               }

               if (esOneworld)
               {
                   //SUBSIDIARIA
                   subsidiary = recordTransac.getValue({
                       fieldId: `subsidiary`
                   });
               }
               log.debug(nameProcess,`96. subsidiary: ${subsidiary} - configLetrasCompras: ${configLetrasCompras}`);
               let configWHT = getConfigWHT(subsidiary);
               log.debug(nameProcess,`98. configWHT: ${JSON.stringify(configWHT)}`);

               let countLinesCredit = recordTransac.getLineCount({ sublistId: idSublistC });
               log.debug(nameProcess, `101. CountLinesCredit: ${countLinesCredit}`);
       
               for (k = 0; k < countLinesCredit; k++)
               {
                   recordTransac.selectLine({
                       sublistId: idSublistC,
                       line: k
                   });

                   let apply = recordTransac.getCurrentSublistValue({
                       sublistId: idSublistC,
                       fieldId: `apply`
                   });

                   if (apply)
                   {
                       let docNumber = recordTransac.getCurrentSublistValue({
                           sublistId: idSublistC,
                           fieldId: `doc`
                       });

                       let amount = recordTransac.getCurrentSublistValue({
                           sublistId: idSublistC,
                           fieldId: `amount`
                       });

                       let totalAmount = recordTransac.getCurrentSublistValue({
                           sublistId: idSublistC,
                           fieldId: `total`
                       });
                       
                       let objeto = {docNumber: docNumber, totalAmount: totalAmount, amount: amount};

                       arrTransacciones.push(docNumber);
                       arrTransPagar.push(objeto);
                   }
               }

               log.debug(nameProcess, `139. arrTransacciones: ${JSON.stringify(arrTransacciones)} - arrTransPagar: ${JSON.stringify(arrTransPagar)}`);

               if (arrTransacciones.length > 0)
               {
                   if (configLetrasCompras)
                   {
                       let resultLetras = getLetras(arrTransacciones);
                       log.debug(nameProcess, `146. result: ${JSON.stringify(resultLetras)}`);

                       let resultLetras2 = getLetras2(arrTransacciones);
                       log.debug(nameProcess, `149. resultLetras2: ${JSON.stringify(resultLetras2)}`);

                       //PAGO DE LETRAS
                       if (resultLetras.length > 0)
                       {
                           for (let j = 0; j < arrTransPagar.length; j++)
                           {
                               let resultFilter = resultLetras.filter(element => element.id == arrTransPagar[j].docNumber);
                               log.debug(nameProcess, `154. resultFilter: ${JSON.stringify(resultFilter)}`);
                               if (resultFilter.length > 0)
                               {
                                   let id = resultFilter[0].id;
                                   let pendingAmount = arrTransPagar[j].amount;
                                   let totalAmount = arrTransPagar[j].totalAmount;
                                   let coeficiente = parseFloat(pendingAmount,10) / parseFloat(totalAmount,10);
                                   let montoRetencion = parseFloat(resultFilter[0].importeRet,10) * parseFloat(coeficiente,10);

                                   if (montoRetencion > 0.00)
                                   {
                                       contadorRetenciones = parseInt(contadorRetenciones) + 1;

                                       recordTransac.selectNewLine({
                                           sublistId: idSublistRetDet
                                       });
                   
                                       recordTransac.setCurrentSublistValue({
                                           sublistId: idSublistRetDet,
                                           fieldId: `custrecord_ptly_letra_pp_ret_id_trans_or`,
                                           value: id
                                       });

                                       recordTransac.setCurrentSublistValue({
                                           sublistId: idSublistRetDet,
                                           fieldId: `custrecord_ptly_letra_pp_ret_mo`,
                                           value: totalAmount
                                       });

                                       recordTransac.setCurrentSublistValue({
                                           sublistId: idSublistRetDet,
                                           fieldId: `custrecord_ptly_letra_pp_ret_imp_pag`,
                                           value: pendingAmount
                                       });

                                       recordTransac.setCurrentSublistValue({
                                           sublistId: idSublistRetDet,
                                           fieldId: `custrecord_ptly_letra_pp_ret_imp_ret`,
                                           value: montoRetencion
                                       });
                                           
                                       recordTransac.commitLine({
                                           sublistId: idSublistRetDet
                                       });

                                       let objeto = { indice: contadorRetenciones, idTransaccion: id, totalTransaccion: totalAmount, totalPagar: pendingAmount, totalRetencion: montoRetencion, tipo: `letra` };
                                       arrRetenciones.push(objeto);
                                   }
                               }

                               let resultFilter2 = resultLetras2.filter(element => element.id == arrTransPagar[j].docNumber);
                               log.debug(nameProcess, `208. resultFilter2: ${JSON.stringify(resultFilter2)}`);
                               if (resultFilter2.length > 0)
                               {
                                   arrTransPagar[j].type = `Letras por Pagar`;
                               }
                           }
                           recordTransac.setValue({
                               fieldId: `custbody_ptly_letra_pp_gen_comp_ret`,
                               value: true
                           });

                           let qtyRetDet = recordTransac.getLineCount({
                               sublistId: idSublistRetDet
                           });
                           
                           log.debug(nameProcess, `223. qtyRetDet: ${qtyRetDet}`);
                       }
                   }

                   let resultBill = getFacturas(arrTransacciones);
                   log.debug(nameProcess, `228. resultBill: ${JSON.stringify(resultBill)}`);

                   //PAGO DE FACTURAS
                   if (resultBill.length > 0)
                   {
                       for (let j = 0; j < resultBill.length; j++)
                       {
                           if (resultBill[j].detraccion <= 0)
                           {
                               let resultFilter = arrTransPagar.filter(element => element.docNumber == resultBill[j].id);
                               log.debug(nameProcess, `238. resultFilter: ${JSON.stringify(resultFilter)}`);
                               if (resultFilter.length > 0)
                               {
                                   totalSinDetraccion = parseFloat(resultFilter[0].amount,10) + parseFloat(totalSinDetraccion,10);
                                   totalFacturaSinDetraccion = parseFloat(resultFilter[0].totalAmount,10) + parseFloat(totalFacturaSinDetraccion,10);
                               }
                           }
                       }

                       if (totalSinDetraccion > 0.00)
                           totalSinDetraccionSoles =  parseFloat(totalSinDetraccion,10) * parseFloat(exchangeRate,10);

                       if (totalFacturaSinDetraccion > 0.00)
                           totalFacturaSinDetraccionSoles =  parseFloat(totalFacturaSinDetraccion,10) * parseFloat(exchangeRate,10);

                       for (let j = 0; j < arrTransPagar.length; j++)
                       {
                           let resultFilter = resultBill.filter(element => element.id == arrTransPagar[j].docNumber);
                           log.debug(nameProcess, `256. resultFilter: ${JSON.stringify(resultFilter)}`);
                           if (resultFilter.length > 0)
                           {
                               let id = resultFilter[0].id;
                               let totalAmount = arrTransPagar[j].totalAmount;
                               let pendingAmount = arrTransPagar[j].amount;
                               let detraccion = resultFilter[0].detraccion;
                               let tc = resultFilter[0].tc;
                               
                               let prov_ar = false;
                               if (resultFilter[0].prov_ar == `T`)
                                   prov_ar = true;

                               let prov_bc = false;
                               if (resultFilter[0].prov_bc == `T`)
                                   prov_bc = true;

                               let pendingAmountSoles = parseFloat(arrTransPagar[j].amount,10) * parseFloat(tc,10);
                               log.debug(nameProcess, `274. indice: ${j} - pendingAmountSoles: ${pendingAmountSoles} - esOneworld: ${esOneworld}`);

                               if (esOneworld)
                               {
                                   if (resultFilter[0].sub_ar == `T`)
                                       sub_ar = true;
                               }
                               else
                               {
                                   let companyID = getCompanyInformationData();
                                   log.debug(nameProcess,`284. indice: ${j} - companyID: ${JSON.stringify(companyID)}`);
               
                                   if (companyID.body.sub_ar == `T` || companyID.body.sub_ar == true)
                                       sub_ar = true;
                               }

                               log.debug(nameProcess, `290. indice: ${j} - sub_ar: ${sub_ar}`);
                               if (sub_ar)
                               {
                                   let montoRetencion = 0.00;
                                   if (!prov_ar && !prov_bc)
                                   {
                                       let montoRet = parseFloat(configWHT[0].montoRetencion,10);
                                       log.debug(nameProcess,`297. indice: ${j} - pendingAmountSoles: ${pendingAmountSoles} - total: ${total} - totalSinDetraccion: ${totalSinDetraccion} - totalSinDetraccionSoles: ${totalSinDetraccionSoles} - detraccion: ${detraccion} - montoRet: ${montoRet} - totalFacturaSinDetraccion: ${totalFacturaSinDetraccion} - totalFacturaSinDetraccionSoles: ${totalFacturaSinDetraccionSoles}`);
                                       
                                       //SIN DETRACCION
                                       //1. Monto factura > 700 && detraccion = 0.00
                                       //2. Suma de importes de pago facturas a pagar sin detraccion > 700 && detraccion = 0.00
                                       //3. Suma de importes original de facturas a pagar sin detraccion > 700 && detraccion = 0.00 && Suma de importes de pago facturas a pagar sin detraccion < 700
                                       if ((pendingAmountSoles > montoRet && (isEmpty(detraccion) || detraccion == 0.00 || detraccion == 0.0 || detraccion == 0)) ||
                                           (totalSinDetraccionSoles > montoRet && (isEmpty(detraccion) || detraccion == 0.00 || detraccion == 0.0 || detraccion == 0)) ||
                                           (totalFacturaSinDetraccionSoles > montoRet && (isEmpty(detraccion) || detraccion == 0.00 || detraccion == 0.0 || detraccion == 0) && totalSinDetraccionSoles < montoRet))
                                       {
                                           let porcRetencion = configWHT[0].porcRetencion;
                                           let porcMontoPendiente = parseFloat(100,10) - parseFloat(porcRetencion,100);
                                           montoRetencion = (parseFloat(pendingAmount,10) * parseFloat(porcRetencion,10)) / parseFloat(100,10);
                                           log.debug(nameProcess,`310. indice: ${j} - porcRetencion: ${porcRetencion} - porcMontoPendiente: ${porcMontoPendiente}  - montoRetencion: ${montoRetencion}`);

                                           if (montoRetencion > 0.00)
                                           {
                                               contadorRetenciones = parseInt(contadorRetenciones) + 1;

                                               log.debug(nameProcess,`316. indice: ${j} - contadorRetenciones: ${contadorRetenciones}`);

                                               recordTransac.selectNewLine({
                                                   sublistId: idSublistRetDet
                                               });
                           
                                               recordTransac.setCurrentSublistValue({
                                                   sublistId: idSublistRetDet,
                                                   fieldId: `custrecord_ptly_letra_pp_ret_id_trans_or`,
                                                   value: id
                                               });

                                               recordTransac.setCurrentSublistValue({
                                                   sublistId: idSublistRetDet,
                                                   fieldId: `custrecord_ptly_letra_pp_ret_mo`,
                                                   value: totalAmount
                                               });
                                               
                                               recordTransac.setCurrentSublistValue({
                                                   sublistId: idSublistRetDet,
                                                   fieldId: `custrecord_ptly_letra_pp_ret_imp_ret`,
                                                   value: montoRetencion
                                               });

                                               montoRetencion = recordTransac.getCurrentSublistValue({
                                                   sublistId: idSublistRetDet,
                                                   fieldId: `custrecord_ptly_letra_pp_ret_imp_ret`
                                               });

                                               let montoAPagar = parseFloat(pendingAmount,10) - parseFloat(montoRetencion,10);
                                               log.debug(nameProcess,`346. indice: ${j} - montoRetencion: ${montoRetencion} - montoAPagar: ${montoAPagar}`);

                                               recordTransac.setCurrentSublistValue({
                                                   sublistId: idSublistRetDet,
                                                   fieldId: `custrecord_ptly_letra_pp_ret_imp_pag`,
                                                   value: montoAPagar
                                               });
                                                   
                                               recordTransac.commitLine({
                                                   sublistId: idSublistRetDet
                                               });

                                               let objeto = { indice: contadorRetenciones, idTransaccion: id, totalTransaccion: totalAmount, totalPagar: montoAPagar, totalRetencion: montoRetencion, tipo: `bill` };
                                               arrRetenciones.push(objeto);
                                           }
                                       }
                                   }
                               }
                               else
                               {
                                   log.debug(nameProcess, `No se cumplen las condiciones para calcular retenciones a la transacción`);
                               }
                           }
                       }
                   }

                   if (contadorRetenciones > 0)
                   {
                       recordTransac.setValue({
                           fieldId: `custbody_ptly_letra_pp_gen_comp_ret`,
                           value: true
                       });
                   }

                   if (arrRetenciones.length > 0)
                   {
                       let arrRetenciones_id = [];
                       for (k = 0; k < arrRetenciones.length; k++)
                       {
                           arrRetenciones_id.push(arrRetenciones[k].idTransaccion);
                       }
                       log.debug(nameProcess, `387. arrRetenciones_id: ${JSON.stringify(arrRetenciones_id)}`);

                       let dataFacturasAux = getFacturasLetras(arrRetenciones_id);
                       log.debug(nameProcess, `390. dataFacturasAux: ${JSON.stringify(dataFacturasAux)}`);

                       log.debug(nameProcess, `392. arrRetenciones: ${JSON.stringify(arrRetenciones)}`);
                       for (k = 0; k < arrRetenciones.length; k++)
                       {
                           //let dataFacturasSum = getFacturasLetrasSum(arrRetenciones[k].idTransaccion);
                           //log.debug(nameProcess,`380. indice K: ${k} - idTransaccion: ${arrRetenciones[k].idTransaccion} - dataFacturas: ${JSON.stringify(dataFacturas)} - dataFacturasSum: ${JSON.stringify(dataFacturasSum)}`);
                           let parentId = arrRetenciones[k].idTransaccion;
                           let dataFacturas = dataFacturasAux.filter(element => (element[`parentId`] == parentId));
                           log.debug(nameProcess, `399. parentId: ${parentId} - dataFacturas: ${JSON.stringify(dataFacturas)}`);

                           if (dataFacturas.length > 0)
                           {
                               let montoOriginalSum = 0.00;
                               let montoRetSum = 0.00;
                               for (let i=0; i < dataFacturas.length; i++)
                               {
                                   montoOriginalSum = parseFloat(montoOriginalSum,10) + parseFloat(dataFacturas[i].montoOriginal,10);
                                   montoRetSum = parseFloat(montoRetSum,10) + parseFloat(dataFacturas[i].montoRetencion,10);
                               }


                               log.debug(nameProcess,`398. indice K: ${k} - idTransaccion: ${arrRetenciones[k].idTransaccion} - montoOriginalSum: ${montoOriginalSum} - montoRetSum: ${montoRetSum}`);
                               for (let i=0; i < dataFacturas.length; i++)
                               {
                                   const idSublistFacturas = `recmachcustrecord_ptly_letra_pp_bill_relac_vpay`;
                                   
                                   recordTransac.selectNewLine({
                                       sublistId: idSublistFacturas
                                   });
           
                                   //TRANSACCION
                                   recordTransac.setCurrentSublistValue({
                                       sublistId: idSublistFacturas,
                                       fieldId: `custrecord_ptly_letra_pp_bill_relac_bill`,
                                       value: dataFacturas[i].idFactura
                                   });
                                   
                                   //MONTO FACTURA ORIGINAL
                                   recordTransac.setCurrentSublistValue({
                                       sublistId: idSublistFacturas,
                                       fieldId: `custrecord_ptly_letra_pp_bill_relac_mo`,
                                       value: dataFacturas[i].montoOriginal
                                   });
                                   log.debug(nameProcess,`405. indice: ${arrRetenciones[k].indice}`);
                                   let coeficiente = parseFloat(dataFacturas[i].montoOriginal,10) / parseFloat(montoOriginalSum,10);
                                   let coeficienteRet = parseFloat(dataFacturas[i].montoRetencion,10) / parseFloat(montoRetSum,10);
                                   log.debug(nameProcess,`407. indice: ${arrRetenciones[k].indice} - arrRetenciones[k].totalPagar: ${arrRetenciones[k].totalPagar} - arrRetenciones[k].totalRetencion: ${arrRetenciones[k].totalRetencion} - dataFacturas[${i}].montoOriginal: ${dataFacturas[i].montoOriginal} - coeficiente: ${coeficiente} - coeficienteRet: ${coeficienteRet}`);

                                   let amountPayment = parseFloat(arrRetenciones[k].totalPagar,10) * parseFloat(coeficiente,10);
                                   log.debug(nameProcess,`410. indice: ${arrRetenciones[k].indice} - amountPayment: ${amountPayment}`);

                                   //MONTO FACTURA A PAGAR
                                   recordTransac.setCurrentSublistValue({
                                       sublistId: idSublistFacturas,
                                       fieldId: `custrecord_ptly_letra_pp_bill_relac_mp`,
                                       value: amountPayment
                                   });
                       
                                   let amountPaymentRet = parseFloat(arrRetenciones[k].totalRetencion,10) * parseFloat(coeficienteRet,10);
                                   log.debug(nameProcess,`420. idRetDet: ${arrRetenciones[k].indice} - amountPaymentRet: ${amountPaymentRet}`);

                                   //MONTO RETENCION A PAGAR
                                   recordTransac.setCurrentSublistValue({
                                       sublistId: idSublistFacturas,
                                       fieldId: `custrecord_ptly_letra_pp_bill_relac_mr`,
                                       value: amountPaymentRet,
                                       ignoreFieldChange: false
                                   });
                       
                                   recordTransac.commitLine({
                                       sublistId: idSublistFacturas
                                   });
                               }
                           }
                           else
                           {
                               const idSublistFacturas = `recmachcustrecord_ptly_letra_pp_bill_relac_vpay`;
                               recordTransac.selectNewLine({
                                   sublistId: idSublistFacturas
                               });
       
                               //FACTURA
                               recordTransac.setCurrentSublistValue({
                                   sublistId: idSublistFacturas,
                                   fieldId: `custrecord_ptly_letra_pp_bill_relac_bill`,
                                   value: arrRetenciones[k].idTransaccion
                               });
                               
                               let resultVPData = arrRetenciones;
                               log.debug(nameProcess,`450. resultVPData: ${JSON.stringify(resultVPData)}`);

                               if (resultVPData.length > 0)
                               {
                                   let resultFilter = resultVPData.filter(element => element.idTransaccion == arrRetenciones[k].idTransaccion && element.tipo == `bill` );
                                   log.debug(nameProcess,`455. resultFilter: ${JSON.stringify(resultFilter)}`);

                                   if (resultFilter.length > 0)
                                   {
                                       //MONTO A PAGAR
                                       recordTransac.setCurrentSublistValue({
                                           sublistId: idSublistFacturas,
                                           fieldId: `custrecord_ptly_letra_pp_bill_relac_mp`,
                                           value: resultFilter[0].totalPagar
                                       });
                                   }
                               }
                   
                               //MONTO RETENCION
                               recordTransac.setCurrentSublistValue({
                                   sublistId: idSublistFacturas,
                                   fieldId: `custrecord_ptly_letra_pp_bill_relac_mr`,
                                   value: arrRetenciones[k].totalRetencion,
                                   ignoreFieldChange: false
                               });
                   
                               recordTransac.commitLine({
                                   sublistId: idSublistFacturas
                               });
                           }
                       }

                       //SE RECORRE SUBLISTA ESTANDAR PARA RESTAR IMPORTE DE RETENCION EN EL PAGO (EN CASO DE APLICAR)
                       for (k = 0; k < countLinesCredit; k++)
                       {
                           recordTransac.selectLine({
                               sublistId: idSublistC,
                               line: k
                           });
       
                           let apply = recordTransac.getCurrentSublistValue({
                               sublistId: idSublistC,
                               fieldId: `apply`
                           });
       
                           if (apply)
                           {
                               let docNumber = recordTransac.getCurrentSublistValue({
                                   sublistId: idSublistC,
                                   fieldId: `doc`
                               });

                               let result = arrRetenciones.filter(element => (element.idTransaccion == docNumber));
                               log.debug(nameProcess, `503. result: ${JSON.stringify(result)}`);
                               if (result.length > 0)
                               {
                                   if (docNumber == result[0].idTransaccion)
                                   {
                                       recordTransac.setCurrentSublistValue({
                                           sublistId: idSublistC,
                                           fieldId: `amount`,
                                           value: result[0].totalPagar
                                       });
                                   }
                               }
                           }
                       }
                   }

                   const idSublistPagoDet = `recmachcustrecord_ptly_letra_det_pago`;
                   const trandate = recordTransac.getValue({
                       fieldId: `trandate`
                   });
                   const currency = recordTransac.getValue({
                       fieldId: `currency`
                   });

                   log.debug(nameProcess, `527. arrTransPagar: ${JSON.stringify(arrTransPagar)} - trandate: ${trandate} - currency: ${currency}`);

                   for (let j = 0; j < arrTransPagar.length; j++)
                   {
                       let type = arrTransPagar[j].type;

                       if (type == `Letras por Pagar`)
                       {
                           let idLetra = arrTransPagar[j].docNumber;
                           let amount = arrTransPagar[j].amount;

                           recordTransac.selectNewLine({
                               sublistId: idSublistPagoDet
                           });

                           //LETRA
                           recordTransac.setCurrentSublistValue({
                               sublistId: idSublistPagoDet,
                               fieldId: `custrecord_ptly_letra_det_pag_id`,
                               value: idLetra
                           });

                           //FECHA PAGO
                           recordTransac.setCurrentSublistValue({
                               sublistId: idSublistPagoDet,
                               fieldId: `custrecord_ptly_letra_det_pag_date`,
                               value: trandate
                           });

                           //IMPORTE PAGO
                           recordTransac.setCurrentSublistValue({
                               sublistId: idSublistPagoDet,
                               fieldId: `custrecord_ptly_letra_det_pag_imp`,
                               value: amount
                           });

                           //MONEDA PAGO
                           recordTransac.setCurrentSublistValue({
                               sublistId: idSublistPagoDet,
                               fieldId: `custrecord_ptly_letra_det_pag_currency`,
                               value: currency
                           });

                           recordTransac.commitLine({
                               sublistId: idSublistPagoDet
                           });
                       }
                   }
               }
           
       
       } catch (e) {
           log.error(nameProcess, `Netsuite Exception onAction - Details ` + e.message);
       }

       log.audit(nameProcess, `onAction - FIN del nameProcess`);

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

   let getLetras = (arrayId) => {

       let data = [];
       //let result = false;
       let ssTransactions = search.load({
           id: `customsearch_ptly_letra_pp_gen`
       });

       let filtroId = search.createFilter({
           name: `internalid`,
           operator: search.Operator.ANYOF,
           values: arrayId
       });
       ssTransactions.filters.push(filtroId);
       log.audit(`630`, `ssTransactions.filters: ${JSON.stringify(ssTransactions.filters)}`);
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
           let object = {};
           object.id = completeResultSet[j].getValue(resultSearch.columns[0]);
           object.importeRet = completeResultSet[j].getValue(resultSearch.columns[1]);
           data.push(object);
       }

       return data;

   }

   let getLetras2 = (arrayId) => {

       let data = [];
       let ssTransactions = search.load({
           id: `customsearch_ptly_letra_pp_gen`
       });

       ssTransactions.filters = [];

       let filtroRecordType = search.createFilter({
           name: `formulatext`,
           formula: `{recordtype}`,
           operator: search.Operator.IS,
           values: `customtransaction_ns_letraxp`
       });
       ssTransactions.filters.push(filtroRecordType);

       let filtroId = search.createFilter({
           name: `internalid`,
           operator: search.Operator.ANYOF,
           values: arrayId
       });
       ssTransactions.filters.push(filtroId);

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
           let object = {};
           object.id = completeResultSet[j].getValue(resultSearch.columns[0]);
           object.importeRet = completeResultSet[j].getValue(resultSearch.columns[1]);
           data.push(object);
       }

       return data;

   }

   let getFacturas = (arrayId) => {

       let arrayBill = [];
       //let result = false;
       let ssTransactions = search.load({
           id: `customsearch_ptly_bill_vend_pay`
       });

       let filtroId = search.createFilter({
           name: `internalid`,
           operator: search.Operator.ANYOF,
           values: arrayId
       });
       ssTransactions.filters.push(filtroId);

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


       for (let i = 0; i < completeResultSet.length; i++)
       {
           let objBill = {};
           objBill.id = completeResultSet[i].getValue({name: resultSearch.columns[0]});
           objBill.trandate = completeResultSet[i].getValue({name: resultSearch.columns[1]});
           objBill.tranid = completeResultSet[i].getValue({name: resultSearch.columns[4]});
           objBill.pendingAmount = completeResultSet[i].getValue({name: resultSearch.columns[7]});
           objBill.detraccion = completeResultSet[i].getValue({name: resultSearch.columns[8]});
           objBill.tc = completeResultSet[i].getValue({name: resultSearch.columns[9]});
           objBill.sub_ar = completeResultSet[i].getValue({name: resultSearch.columns[10]});
           objBill.prov_ar = completeResultSet[i].getValue({name: resultSearch.columns[11]});
           objBill.prov_bc = completeResultSet[i].getValue({name: resultSearch.columns[12]});
           objBill.pendingAmountSoles = completeResultSet[i].getValue({name: resultSearch.columns[13]});
           arrayBill.push(objBill);
       }

       return arrayBill;

   }

   let getConfigWHT = (subsidiaria) => {

       let data = [];
       let ssConfig = search.load({
           id: `customsearch_ptly_letra_pp_ns_pe_wh`
       });

       if (!isEmpty(subsidiaria))
       {
           let filtroSubsidiaria = search.createFilter({
               name: `custrecord_ns_sub_wht`,
               operator: search.Operator.IS,
               values: subsidiaria
           });
           ssConfig.filters.push(filtroSubsidiaria);
       }

       let resultSearch = ssConfig.run();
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
           objeto.idConfig = completeResultSet[j].getValue(resultSearch.columns[0]);
           objeto.porcRetencion = completeResultSet[j].getValue(resultSearch.columns[2]);
           objeto.montoRetencion = completeResultSet[j].getValue(resultSearch.columns[7]);
           objeto.ccRetencion = completeResultSet[j].getValue(resultSearch.columns[8]);
           objeto.idSerieRet = completeResultSet[j].getValue(resultSearch.columns[9]);
           data.push(objeto);
       }

       return data;
   }

   let getConfig = () => {

       let data = [];
       let ssTransactions = search.load({
           id: `customsearch_ptly_nufocus_hab_func`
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
           objeto.idItem = completeResultSet[j].getValue(resultSearch.columns[0]);
           objeto.habLetrasVentas = completeResultSet[j].getValue(resultSearch.columns[1]);
           objeto.habLetrasCpras = completeResultSet[j].getValue(resultSearch.columns[2]);
           objeto.esOneworld = completeResultSet[j].getValue(resultSearch.columns[3]);
           objeto.idSubsidiaria = completeResultSet[j].getValue(resultSearch.columns[13]);
           data.push(objeto);
       }

       return data;
   }

   let getFacturasLetras = (idLetra) => {

       let data = [];
       let ssTransactions = search.load({
           id: `customsearch_ptly_letra_pp_fact_relac`
       });

       let filtroLetra = search.createFilter({
           name: `custrecord_ptly_letra_pp_bill_relac_l_pp`,
           operator: search.Operator.ANYOF,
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
           objeto.monto = completeResultSet[j].getValue(resultSearch.columns[1]);
           objeto.montoRetencion = completeResultSet[j].getValue(resultSearch.columns[2]);
           objeto.tipoDcto = completeResultSet[j].getValue(resultSearch.columns[3]);
           objeto.serie = completeResultSet[j].getValue(resultSearch.columns[5]);
           objeto.numeroDcto = completeResultSet[j].getValue(resultSearch.columns[6]);
           objeto.montoOriginal = completeResultSet[j].getValue(resultSearch.columns[7]);
           objeto.parentId = completeResultSet[j].getValue(resultSearch.columns[9]);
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
           objeto.montoRetSum = completeResultSet[j].getValue(resultSearch.columns[1]);
           data.push(objeto);
       }

       return data;
   }

   let getCompanyInformationData = () => {

       let responseObj = { error: false, mensaje: ``, response: null, body: null };

       try
       {
           let urlResolve = url.resolveScript({
               scriptId: `customscript_ptly_letra_pp_get_ci_sl`,
               deploymentId: `customdeploy1`,
               returnExternalUrl: true
           });
           
           //log.debug(nameProcess,`800. urlResolve: ${urlResolve}`);

           if (!isEmpty(urlResolve))
           {
               let response = https.get({
                   url: urlResolve
               });
       
               if (response.code == 200)
               {
                   responseObj.response = response;
                   responseObj.body = JSON.parse(response.body);
               }
           }
           return responseObj;
       }
       catch(e)
       {
           responseObj.error = true;
           responseObj.mensaje = `Excepcion inesperada al invocar función getCompanyInformationData - Detalle: ${JSON.stringify(e)}`;
       }
   }

   return {
       onAction : onAction
   };
   
});
