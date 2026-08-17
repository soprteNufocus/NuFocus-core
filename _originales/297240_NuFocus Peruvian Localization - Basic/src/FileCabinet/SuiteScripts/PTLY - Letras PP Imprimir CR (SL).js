/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 * @NModuleScope SameAccount
 */

 define([`N/file`, `N/runtime`, `N/record`, `N/search`, `N/render`, `N/config`, `N/url`, `N/format`],

 function(file, runtime, recordM, search, render, configM, url, format) {

     const proceso = `PTLY - Letras PP Imprimir CR (SL)`;
     /**
      * Definition of the Suitelet script trigger point.
      *
      * @param {Object} context
      * @param {ServerRequest} context.request - Encapsulation of the incoming request
      * @param {ServerResponse} context.objeto - Encapsulation of the Suitelet objeto
      * @Since 2015.2
      */
     let onRequest = (context) => {
        
        const script = runtime.getCurrentScript();
        const accountId = runtime.accountId;
        log.audit(proceso, `24. Method: ${context.request.method} - Remaining usage: ${script.getRemainingUsage()} - accountId ${accountId}`);

        try
        {
            let esOneWorld = false;
            let config = getConfig();
            let configSubsidiary = [];
            let dataCompany = false;
            log.debug(proceso,`32. config: ${JSON.stringify(config)} - configSubsidiary: ${JSON.stringify(configSubsidiary)} - esOneWorld: ${esOneWorld}`);

            let params = getParams();
            log.debug(proceso, `35 - params: ${JSON.stringify(params)}`);

            if (!isEmpty(params) && !params.error)
            {
                let renderer = render.create();
                let fileHtml = null;
                let idPlantilla = params.idPlantilla;
                let arrIds = null;
                let idTrans = context.request.parameters.idTrans;
                log.debug(proceso, `44 - context.request.parameters: ${JSON.stringify(context.request.parameters)} - idTrans: ${JSON.stringify(idTrans)}`);

                if (!isEmpty(idTrans))
                    arrIds= idTrans.toString().split(`,`);
                else
                    arrIds = [];

                let idFolder = params.idFolder;
                let objeto = { error: false, message: ``, idFile: null, fileUrl: `` };
                
                log.debug(proceso, `54 - idPlantilla: ${idPlantilla} - idFolder: ${idFolder} - arrIds: ${JSON.stringify(arrIds)}`);

                if (arrIds.length > 0)
                {
                    if (!isEmpty(idPlantilla))
                    {
                        fileHtml = file.load({
                            id: idPlantilla
                        });

                        log.debug(proceso, `64 - fileHtml: ${JSON.stringify(fileHtml)}`);

                        let template = fileHtml.getContents(); //get the contents
                        template = "<?xml version=\"1.0\"?>\n<!DOCTYPE pdf PUBLIC \"-//big.faceless.org//report\" \"report-1.1.dtd\">" + template;
                        renderer.templateContent = template; 

                        log.debug(proceso, `70 - template: ${JSON.stringify(template)}`);
                        log.debug(proceso, `71 - arrIds: ${JSON.stringify(arrIds)}`);

                        let dataPayment = getData(arrIds);
                        log.debug(proceso, `74 - dataPayment: ${JSON.stringify(dataPayment)}`);

                        if (dataPayment.length > 0)
                        {
                            let totalPagado = 0.0;
                            let totalRetenido = 0.0;
                            let totalRetenidoLetras = ``;

                            for (k = 0; k < dataPayment.length; k++)
                            {
                                totalPagado = parseFloat(totalPagado,10) + parseFloat(dataPayment[k].montoSum,10);
                                totalRetenido = parseFloat(totalRetenido,10) + parseFloat(dataPayment[k].montoRetenidoSum,10);
                            }

                            if (totalRetenido > 0.00)
                                totalRetenidoLetras = getNumeroEnLetras(totalRetenido.toFixed(2));

                            let totales = { totalRetenido: format.format({value:totalRetenido, type: format.Type.CURRENCY}), totalPagado: format.format({value:totalPagado, type: format.Type.CURRENCY}), totalRetenidoLetras: `${totalRetenidoLetras} ${dataPayment[0].currencyLabel}` };
                            log.debug(proceso,`92 - totalRetenidoLetras: ${totalRetenidoLetras}`);
                            let subsidiary = {};
                            if (!isEmpty(dataPayment[0].subsidiaryid) && dataPayment[0].subsidiaryid > 1)
                            {
                                let recSubsidiary =  recordM.load({
                                    type: `subsidiary`,
                                    id: dataPayment[0].subsidiaryid
                                });
        
                                log.debug(proceso, `101 - recSubsidiary: ${JSON.stringify(recSubsidiary)}`);
        
                                if (!isEmpty(recSubsidiary))
                                {       
                                    dataCompany = true;

                                    subsidiary.name = recSubsidiary.getValue({
                                        fieldId: `name`
                                    });

                                    subsidiary.federalidnumber = recSubsidiary.getValue({
                                        fieldId: `federalidnumber`
                                    });
    
                                    subsidiary.idImg = recSubsidiary.getValue({
                                        fieldId: `logo`
                                    });

                                    let mainaddressSubrecord = recSubsidiary.getSubrecord({
                                        fieldId: `mainaddress`
                                    });
                                    log.debug(proceso, `122 - mainaddressSubrecord: ${JSON.stringify(mainaddressSubrecord)}`);
        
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
                                }
                                else
                                {
                                    let message = `Error al cargar registro de subsidiaria - ID: ${dataPayment[0].subsidiaryid}`;
                                    objeto.error = true;
                                    objeto.message = message;
                                    log.error(proceso, message);
                                }
                            }
                            else
                            {
                                let companyInfo = configM.load({
                                    type: configM.Type.COMPANY_INFORMATION
                                });
                        
                                if (!isEmpty(companyInfo))
                                {
                                    dataCompany = true;

                                    subsidiary.name = companyInfo.getValue({
                                        fieldId: `legalname`
                                    });

                                    subsidiary.federalidnumber = companyInfo.getValue({
                                        fieldId: `employerid`
                                    });

                                    subsidiary.idImg = companyInfo.getValue({
                                        fieldId: `pagelogo`
                                    });
    
                                    let mainaddressSubrecord = companyInfo.getSubrecord({
                                        fieldId: `mainaddress`
                                    });
                                    log.debug(proceso, `184 - mainaddressSubrecord: ${JSON.stringify(mainaddressSubrecord)}`);
        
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
                                }
                                else
                                {
                                    let message = `Error al cargar registro de Company Information`;
                                    objeto.error = true;
                                    objeto.message = message;
                                    log.error(proceso, message);
                                }
                            }

                            if (dataCompany)
                            {
                                let urlLogo = getLogoUrl(subsidiary.idImg);
                                log.debug(proceso, `225 - urlLogo: ${urlLogo}`);
                                let urlLogoAux = null;
                                
                                if (!isEmpty(urlLogo))
                                    urlLogoAux = urlLogo.toString().replace(`&c`,`&amp;c`).replace(`&h`,`&amp;h`);

                                log.debug(proceso, `231 - urlLogoAux: ${urlLogoAux}`);

                                let objLogo = { url: urlLogoAux };
                                let dataVendor = getDataVendor(dataPayment[0].vendorId);
                                log.debug(proceso, `235 - dataVendor: ${JSON.stringify(dataVendor)}`);
                                log.debug(proceso, `236 - subsidiary: ${JSON.stringify(subsidiary)}`);
                                let dataComprobante = { serie: dataPayment[0].serieCR, numero: dataPayment[0].numeroCR, fecha: dataPayment[0].fechaPago };

                                if (!isEmpty(params.blankRows) && params.blankRows > 0)
                                {
                                    if (dataPayment.length < params.blankRows)
                                    {
                                        let count = parseInt(params.blankRows) - parseInt(dataPayment.length);
                                        log.debug(proceso, `244 - count: ${JSON.stringify(count)} - dataPayment.length: ${dataPayment.length}`);
                                        if (count > 0)
                                        {
                                            for (let i=0; i < count; i++)
                                            {
                                                let objTransac = { idInterno: ``, tipo: ``, serie: ``, correlativo: ``, fecha: ``, monto: ``, montoRetenido: ``, fechaPago: ``, serieCR: ``, numeroCR: ``, vendorId: ``, subsidiaryid: ``, currencyLabel: `` };
                                                dataPayment.push(objTransac);
                                            }
                                        }
                                    }
                                }

                                let record = {
                                    datosEmpresa: subsidiary,
                                    datosComprobante: dataComprobante,
                                    datosProveedor: dataVendor,
                                    datosPago: dataPayment,
                                    datosTotales: totales,
                                    datosLogo: objLogo
                                };
                                log.debug(proceso, `264 - record: ${JSON.stringify(record)}`);
                                renderer.addCustomDataSource({
                                    format: render.DataSource.OBJECT,
                                    alias: `record`,
                                    data: record
                                });
            
                                let namePDF = `${params.fileName}.pdf`;
                                let stringPDF = renderer.renderAsString();
                                log.debug(proceso, `273 - stringPDF: ${JSON.stringify(stringPDF)}`);
                                let renderPDF = render.xmlToPdf({
                                    xmlString: stringPDF
                                });
                                log.debug(proceso, `277 - record: ${JSON.stringify(renderPDF)}`);
                                renderPDF.name = namePDF;
                                let idFile;
            
                                if (!isEmpty(idFolder))
                                {
                                    renderPDF.folder = idFolder;
                                    renderPDF.isOnline = true;
                                    idFile = renderPDF.save();
                                    log.debug(proceso, `286 - idFile: ${idFile} - renderPDF: ${JSON.stringify(renderPDF)}`);
                                    if (!isEmpty(idFile))
                                    {
                                        let filePDF = file.load({
                                            id: idFile
                                        });
                                        
                                        log.debug(proceso, `293. filePDF: ${JSON.stringify(filePDF)}`);

                                        if (!isEmpty(filePDF))
                                        {
                                            objeto.idFile = idFile;
                                            objeto.fileUrl = filePDF.url;
                                        }
                                    }
                                    log.audit(proceso, `301. Remaining usage: ${script.getRemainingUsage()} - time ${new Date()}`);
                                    log.audit(proceso, `302. objeto: ${JSON.stringify(objeto)}`);
                                }
                            }
                        }
                        else
                        {
                            let message = `Error al cargar datos de transacciones, no se encontro resultados - IDs: ${JSON.stringify(arrIds)}`;
                            objeto.error = true;
                            objeto.message = message;
                            log.error(proceso, message);
                        }
                    }
                    else
                    {
                        let message = `No se recibio ID de Plantilla`;
                        objeto.error = true;
                        objeto.message = message;
                        log.error(proceso, message);
                    }
                }
                else
                {
                    let message = `No se recibio ID de transacciones`;
                    objeto.error = true;
                    objeto.message = message;
                    log.error(proceso, message);
                }
                context.response.write({ output: JSON.stringify(objeto) });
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

     let getData = (arrayId) => 
     {
        let arrayResult = [];

        try
        {
            let saveSearch = search.load({
                id: `customsearch_ptly_letra_pp_imp_ret`
            });

            if (arrayId.length > 0)
            {
                let filtroId = search.createFilter({
                    name: `custrecord_ptly_letra_pp_bill_relac_vpay`,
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
                let monto = format.format({value:completeResultSet[i].getValue({name: resultSearch.columns[5]}), type: format.Type.CURRENCY});
                let montoRetenido = format.format({value:completeResultSet[i].getValue({name: resultSearch.columns[6]}), type: format.Type.CURRENCY});
                let objTransac = {};
                objTransac.idInterno = completeResultSet[i].getValue({name: resultSearch.columns[0]});
                objTransac.tipo = completeResultSet[i].getValue({name: resultSearch.columns[1]});
                objTransac.serie = completeResultSet[i].getValue({name: resultSearch.columns[2]});
                objTransac.correlativo = completeResultSet[i].getValue({name: resultSearch.columns[3]});
                objTransac.fecha = completeResultSet[i].getValue({name: resultSearch.columns[4]});
                objTransac.monto = monto;
                objTransac.montoRetenido = montoRetenido;
                objTransac.montoSum = completeResultSet[i].getValue({name: resultSearch.columns[5]});
                objTransac.montoRetenidoSum = completeResultSet[i].getValue({name: resultSearch.columns[6]});;
                objTransac.fechaPago = completeResultSet[i].getValue({name: resultSearch.columns[7]});
                objTransac.serieCR = completeResultSet[i].getValue({name: resultSearch.columns[8]});
                objTransac.numeroCR = completeResultSet[i].getValue({name: resultSearch.columns[9]});
                objTransac.vendorId = completeResultSet[i].getValue({name: resultSearch.columns[10]});
                objTransac.subsidiaryid = completeResultSet[i].getValue({name: resultSearch.columns[11]});
                objTransac.currencyLabel = completeResultSet[i].getValue({name: resultSearch.columns[12]});
                arrayResult.push(objTransac);
            }
            
            return arrayResult;
        }
        catch(e)
        {
            log.error(proceso, `Excepcion en function getData - Detalles: ${JSON.stringify(e)}`);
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
            objeto.esOneworld = completeResultSet[j].getValue(resultSearch.columns[3]);
            objeto.idSubsidiaria = completeResultSet[j].getValue(resultSearch.columns[13]);
            data.push(objeto);
        }

        return data;
    }

    let getParams = () => {
        
        let objeto = { error: false, mensaje:``, contextocrear:``, contextomodificar:`` };
        
        try {
            let currScript = runtime.getCurrentScript();
            objeto.ids = currScript.getParameter(`custscript_ptly_letra_pp_impr_cr_sl_1`);
            objeto.idPlantilla = currScript.getParameter(`custscript_ptly_letra_pp_impr_cr_sl_2`);
            objeto.idFolder = currScript.getParameter(`custscript_ptly_letra_pp_impr_cr_sl_3`);
            objeto.fileName = currScript.getParameter(`custscript_ptly_letra_pp_impr_cr_sl_4`);
            objeto.blankRows = currScript.getParameter(`custscript_ptly_letra_pp_impr_cr_sl_5`);
        } catch (e) {
            objeto.error = true;
            objeto.mensaje = "Netsuite Error - Excepción: " + e.message;
        }

        return objeto;
    }


    let getDataVendor = (vendorId) => {

        let data = { vatregNumber: ``, companyname: ``};

        let recVendor =  recordM.load({
            type: `vendor`,
            id: vendorId
        });

        log.debug(proceso, `501 - recVendor: ${JSON.stringify(recVendor)}`);

        if (!isEmpty(recVendor))
        {
            let vatregNumber = recVendor.getValue({
                fieldId: `vatregnumber`
            });

            let companyname = recVendor.getValue({
                fieldId: `companyname`
            });

            data = { vatregNumber: vatregNumber, companyname: companyname}
        }

        return data;
    }

    let getNumeroEnLetras = (numero) => {

        if (!isEmpty(numero)) {
    
            let partes = numero.toString().split(`.`);
            let parteEntera = partes[0];
            let parteDecimal = partes[1];
            let parteEnteraLetras = ``;
            //Convierto la parte entera en letras
            parteEnteraLetras = getNumberLiteral(parteEntera);
            // le hago un TRIM a la parte entera en letras
            parteEnteraLetras = parteEnteraLetras.replace(/^\s*|\s*$/g, ``);
    
            if (isEmpty(parteDecimal))
                parteDecimal = `00`;

            if (parteDecimal.length == 1)
                parteDecimal = `${parteDecimal}0`;

            let numeroEnLetras = `${parteEnteraLetras} con ${parteDecimal}`;
    
            // dejo toda la palabra en mayusculas
            numeroEnLetras = numeroEnLetras.toUpperCase();
    
            // le agrego MN (Moneda Nacional) al final
            numeroEnLetras = `${numeroEnLetras}/100`;
    
            return numeroEnLetras;
        }
    
        return null;
    }
    
    let getNumberLiteral = (n) =>{
    
        let m0,
        cm,
        dm,
        um,
        cmi,
        dmi,
        umi,
        ce,
        de,
        un,
        hlp,
        decimal;
    
        if (isNaN(n)) {
    
            alert(`La Cantidad debe ser un valor Numerico.`);
            return null;
        }
        m0 = parseInt(n / 1000000000000);
        rm0 = n % 1000000000000;
        m1 = parseInt(rm0 / 100000000000);
        rm1 = rm0 % 100000000000;
        m2 = parseInt(rm1 / 10000000000);
        rm2 = rm1 % 10000000000;
        m3 = parseInt(rm2 / 1000000000);
        rm3 = rm2 % 1000000000;
        cm = parseInt(rm3 / 100000000);
        r1 = rm3 % 100000000;
        dm = parseInt(r1 / 10000000);
        r2 = r1 % 10000000;
        um = parseInt(r2 / 1000000);
        r3 = r2 % 1000000;
        cmi = parseInt(r3 / 100000);
        r4 = r3 % 100000;
        dmi = parseInt(r4 / 10000);
        r5 = r4 % 10000;
        umi = parseInt(r5 / 1000);
        r6 = r5 % 1000;
        ce = parseInt(r6 / 100);
        r7 = r6 % 100;
        de = parseInt(r7 / 10);
        r8 = r7 % 10;
        un = parseInt(r8 / 1);
    
        //r9=r8%1;
        999123456789
        if (n < 1000000000000 && n >= 1000000000) {
    
            tmp = n.toString();
            s = tmp.length;
            tmp1 = tmp.slice(0, s - 9)
                tmp2 = tmp.slice(s - 9, s);
    
            tmpn1 = getNumberLiteral(tmp1);
            tmpn2 = getNumberLiteral(tmp2);
    
            if (tmpn1.indexOf(`Un`) >= 0)
                pred = ` BILLÃ“N `;
            else
                pred = ` BILLONES `;
    
            return tmpn1 + pred + tmpn2;
        }
    
        if (n < 10000000000 && n >= 1000000) {
    
            mldata = letras(cm, dm, um);
            hlp = mldata.replace(`UN`, `*`);
            if (hlp.indexOf(`*`) < 0 || hlp.indexOf(`*`) > 3) {
    
                mldata = mldata.replace(`UNO`, `UN`);
                mldata += ` MILLONES `;
            } else
                mldata = `UN MILLÃ“N `;
    
            mdata = letras(cmi, dmi, umi);
            cdata = letras(ce, de, un);
    
            if (mdata != `	`) {
                if (n == 1000000)
                    mdata = mdata.replace(`UNO`, `UN`) + `DE`;
                else
                    mdata = mdata.replace(`UNO`, `UN`) + ` MIL `;
            }
    
            return (mldata + mdata + cdata);
        }
        if (n < 1000000 && n >= 1000) {
    
            mdata = letras(cmi, dmi, umi);
            cdata = letras(ce, de, un);
            hlp = mdata.replace(`UN`, `*`);
            if (hlp.indexOf(`*`) < 0 || hlp.indexOf(`*`) > 3) {
    
                mdata = mdata.replace(`UNO`, `UN`);
                return (mdata + ` MIL ` + cdata);
            } else
                return (`UN MIL ` + cdata);
        }
        if (n < 1000 && n >= 1)
            return (letras(ce, de, un));
    
        if (n == 0)
            return ` CERO`;
    
        return `NO DISPONIBLE`
    }
    
    let letras = (c, d, u) => {
    
        let centenas,
        decenas,
        decom;
        let lc = ``;
        let ld = ``;
        let lu = ``;
        centenas = eval(c);
        decenas = eval(d);
        decom = eval(u);
    
        switch (centenas) {
    
        case 0:
            lc = ``;
            break;
        case 1: {
                if (decenas == 0 && decom == 0)
                    lc = `CIEN`;
                else
                    lc = `CIENTO `;
            }
            break;
        case 2:
            lc = `DOSCIENTOS `;
            break;
        case 3:
            lc = `TRESCIENTOS `;
            break;
        case 4:
            lc = `CUATROCIENTOS `;
            break;
        case 5:
            lc = `QUINIENTOS `;
            break;
        case 6:
            lc = `SEISCIENTOS `;
            break;
        case 7:
            lc = `SETECIENTOS `;
            break;
        case 8:
            lc = `OCHOCIENTOS `;
            break;
        case 9:
            lc = `NOVECIENTOS `;
            break;
        }
    
        switch (decenas) {
    
        case 0:
            ld = ``;
            break;
        case 1: {
                switch (decom) {
    
                case 0:
                    ld = `DIEZ`;
                    break;
                case 1:
                    ld = `ONCE`;
                    break;
                case 2:
                    ld = `DOCE`;
                    break;
                case 3:
                    ld = `TRECE`;
                    break;
                case 4:
                    ld = `CATORCE`;
                    break;
                case 5:
                    ld = `QUINCE`;
                    break;
                case 6:
                    ld = `DIECISEIS`;
                    break;
                case 7:
                    ld = `DIECISIETE`;
                    break;
                case 8:
                    ld = `DIECIOCHO`;
                    break;
                case 9:
                    ld = `DIECINUEVE`;
                    break;
                }
            }
            break;
        case 2:
            ld = `VEINTE`;
            break;
        case 3:
            ld = `TREINTA`;
            break;
        case 4:
            ld = `CUARENTA`;
            break;
        case 5:
            ld = `CINCUENTA`;
            break;
        case 6:
            ld = `SESENTA`;
            break;
        case 7:
            ld = `SETENTA`;
            break;
        case 8:
            ld = `OCHENTA`;
            break;
        case 9:
            ld = `NOVENTA`;
            break;
        }
        switch (decom) {
    
        case 0:
            lu = ``;
            break;
        case 1:
            lu = `UNO`;
            break;
        case 2:
            lu = `DOS`;
            break;
        case 3:
            lu = `TRES`;
            break;
        case 4:
            lu = `CUATRO`;
            break;
        case 5:
            lu = `CINCO`;
            break;
        case 6:
            lu = `SEIS`;
            break;
        case 7:
            lu = `SIETE`;
            break;
        case 8:
            lu = `OCHO`;
            break;
        case 9:
            lu = `NUEVE`;
            break;
        }
    
        if (decenas == 1) {
    
            return lc + ld;
        }
        if (decenas == 0 || decom == 0) {
    
            return lc + ld + lu;
        } else {
    
            if (decenas == 2) {
    
                ld = `VEINTI`;
                return lc + ld + lu.toLowerCase();
            } else {
    
                return lc + ld + ` Y ` + lu
            }
        }
    }

    let getLogoUrl = (idImg) => {

        let urlLogo = ``;

        let fileRecord = file.load({
            id: idImg
        });

        log.debug(`859`, `fileRecord: ${JSON.stringify(fileRecord)}`);

        if (!isEmpty(fileRecord))
        {
            log.debug(`863`, `runtime: ${JSON.stringify(runtime)}`);
            let accountId = runtime.accountId;
            let domain = url.resolveDomain({
                hostType: url.HostType.APPLICATION,
                accountId: accountId
            });

            urlLogo = `https://${domain}${fileRecord.url}`;
        }

        return urlLogo;
    }

     return {
         onRequest: onRequest
     };
 });