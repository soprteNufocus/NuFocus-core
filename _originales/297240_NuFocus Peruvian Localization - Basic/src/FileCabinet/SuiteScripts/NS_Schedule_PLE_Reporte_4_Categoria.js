/**
 *@NApiVersion 2.1
 *@NScriptType ScheduledScript
 */

define(['N/search', 'N/runtime', 'N/render', 'N/record', 'N/file'], function (search, runtime, render, record, file) {

  /**
   * Realiza una búsqueda de facturas de proveedor (vendor bills) con retención
   * entre dos fechas para un proveedor específico.
   */
  const searchVendorBillWithWHT = (fechaInicio, fechaFin, proveedorId, subsidiary, periodo) => {
    const searchBill = search.create({
      type: "vendorbill",
      settings: [
        { name: "consolidationtype", value: "ACCTTYPE" },
        { name: "includeperiodendtransactions", value: "F" }
      ],
      filters: [
        ["type", "anyof", "VendBill"],
        "AND",
        ["postingperiod", "abs", periodo],//["trandate", "within", fechaInicio, fechaFin],
        "AND",
        ["mainline", "any", ""],
        "AND",
        ["taxline", "is", "F"],
        "AND",
        ["custbody_ns_document_type", "anyof", "3"],
        "AND",
        ["name", "anyof", proveedorId],
        "AND",
        ["subsidiary", "anyof", subsidiary]
      ],
      columns: [
        search.createColumn({ name: "entity", label: "Proveedor" }),
        search.createColumn({
          name: "formulacurrency",
          formula: "{custcol_4601_witaxbaseamount}",
          label: "Monto base sujeta a retención"
        }),
        search.createColumn({
          name: "formulacurrency",
          formula: "{custcol_4601_witaxamount}",
          label: "Monto retenido"
        }),
        search.createColumn({ name: "tranid", label: "Número de documento" })
      ]
    });

    const resultados = [];
    let totalMontoBase = 0;
    let totalMontoRetenido = 0;

    // Recorre los resultados y acumula los montos
    searchBill.run().each(result => {
      const montoBase = parseFloat(result.getValue(searchBill.columns[1])) || 0;
      const montoRetenido = parseFloat(result.getValue(searchBill.columns[2])) || 0;

      resultados.push({
        proveedor: result.getValue(searchBill.columns[0]),
        montoBase,
        montoRetenido,
        documento: result.getValue(searchBill.columns[3])
      });

      totalMontoBase += montoBase;
      totalMontoRetenido += montoRetenido;

      return true;
    });

    return {
      facturas: resultados,
      totalMontoBase,
      totalMontoRetenido
    };
  };

  /**
   * Busca y devuelve los datos clave de un proveedor por su internal ID.
   */
  const getVendorDataById = (vendorId) => {
    const vendorSearch = search.create({
      type: 'vendor',
      filters: [['internalid', 'anyof', vendorId]],
      columns: [
        search.createColumn({ name: 'entityid' }),
        search.createColumn({ name: 'altname' }),
        search.createColumn({ name: "billaddress", label: "Dirección de facturación" }),
        search.createColumn({
          name: 'formulatext',
          formula: '{vatregnumber}',
          label: 'VAT Number'
        })/*,
        search.createColumn({ name: "custentity_ns_activity_service", label: "Actividad y servicio prestado" })*/
      ]
    });

    let resultObj = null;

    vendorSearch.run().each(result => {
      resultObj = {
        entityId: result.getValue({ name: 'entityid' }),
        companyName: result.getValue({ name: 'altname' }),
        address: result.getValue({ name: 'billaddress' }),
        vatNumber: result.getValue({ name: 'formulatext' }),
        // activityAndService: result.getValue({ name: 'custentity_ns_activity_service' })
      };
      return false; // Solo se necesita el primer resultado
    });

    log.debug('Vendor Search Result', resultObj);
    return resultObj;
  };

  /**
   * Formatea un número como moneda con separadores de miles y dos decimales.
   */
  const formatCurrency = (value) => {
    const number = parseFloat(value);
    if (isNaN(number)) return '';
    return number.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  };
  function validarDatosBusqueda(resultadoBusqueda, logRecordId) {
    // Validamos si el array de facturas existe y tiene elementos
    if (
      !resultadoBusqueda ||
      !Array.isArray(resultadoBusqueda.facturas) ||
      resultadoBusqueda.facturas.length === 0
    ) {
      try {
        record.submitFields({
          type: 'customrecord_ns_custrec_gen_logs',
          id: logRecordId,
          values: {
            custrecord_ts_log_estado_ple: 3, // Código para "Sin datos"
            custrecord_ts_log_mensaje_error: 'No se encontraron facturas con retención en el periodo y filtros dados.'
          }
        });
        log.audit('validarDatosBusqueda', `Log actualizado como sin datos para logId=${logRecordId}`);
      } catch (e) {
        log.error('Error al actualizar log sin datos', e);
      }
      return false;
    }

    return true;
  }

  /**
   * Función principal que ejecuta el script programado.
   * Genera un PDF con la información de rentas y retenciones de un proveedor.
   */
  function execute(context) {
    const scriptObj = runtime.getCurrentScript();
    var logRecordId = 'customrecord_ns_custrec_gen_logs'
    try {
      // Parámetros configurados en el deployment del script
      const filterVendor = scriptObj.getParameter({
        name: 'custscript_ns_vendor_ple_4_rep_cat'
      });
      const filterYear = scriptObj.getParameter({
        name: 'custscript_ns_year_ple_4_rep_cat'
      });
      const filterSubsidiary = scriptObj.getParameter({
        name: 'custscript_ns_subsidiary_ple_4_rep_cat'
      });
      const filterActivityAndService = scriptObj.getParameter({
        name: 'custscript_ns_act_ser_ple_4_rep_cat'
      });
      var fileCabinetId = scriptObj.getParameter({
        name: 'custscript_ns_filecabinet_id'
      });
      log.audit('fileCabinetId', fileCabinetId)
      log.audit('filterYear', filterYear);
      log.audit('filterVendor', filterVendor);
      log.audit('filterSubsidiary', filterSubsidiary);
      // 1. Creamos el record en modo dinámico
      const rec1 = record.create({
        type: logRecordId,
        isDynamic: true
      });

      // 2. Seteamos los valores iniciales
      rec1.setValue({
        fieldId: 'custrecord_ns_subsidiary_log',
        value: filterSubsidiary
      });
      rec1.setValue({
        fieldId: 'custrecord_ns_status_log',
        value: 'Procesando...'
      });
      rec1.setValue({
        fieldId: 'custrecord_ns_report_log',
        value: 'Procesando...'
      });
      rec1.setValue({
        fieldId: 'custrecord_ns_book_log',
        value: 'Reporte de 4 categoria'
      });

      // 3. Guardamos el record y obtenemos el ID
      var id_log = rec1.save({
        enableSourcing: false,
        ignoreMandatoryFields: true
      });

      /*const recordlog = record.create({
        type: logRecordId
      });
      var id_log = recordlog.save();
      record.submitFields({
        type: logRecordId, // Reemplaza con el tipo real de tu registro
        id: id_log,
        values: {
          custrecord_ns_subsidiary_log: filterSubsidiary,
          custrecord_ns_status_log: 'Procesando...',
          custrecord_ns_report_log: 'Procesando...',
          custrecord_ns_book_log: 'Reporte de 4 catagoria'
        }
      });*/

      // Obtener fechas del periodo contable
      const date = search.lookupFields({
        type: 'accountingperiod',
        id: filterYear,
        columns: ['startdate', 'enddate']
      });

      const accountingperiodYear = date.enddate.split('/');
      log.debug('no hay error', 'esta bien');
      // Buscar facturas con retención para ese proveedor y periodo
      const resultSearchVendorBill = searchVendorBillWithWHT(date.startdate, date.enddate, filterVendor, filterSubsidiary, filterYear);
      log.debug('resultSearchVendorBill', resultSearchVendorBill);

      const grossIncome = resultSearchVendorBill.totalMontoBase;
      const taxRetention = resultSearchVendorBill.totalMontoRetenido;

      // Formatear montos
      const formattedGross = formatCurrency(grossIncome);
      const formattedTax = formatCurrency(taxRetention * -1); // Convertimos a negativo

      // Obtener datos del proveedor
      log.debug('no hay error', 'esta bien');
      const vendorData = getVendorDataById(filterVendor);


      const dniVandor = vendorData.vatNumber;
      const vendorName = vendorData.companyName;
      const vendorNameSplit = vendorName.split(' ');
      const vendorAdressSlipt = vendorData.address.split('\n');
      log.debug('vendorAdressSlipt', vendorAdressSlipt);
      let vendorAdrres
      if(vendorAdressSlipt[0].includes(vendorNameSplit)){
        vendorAdrres = vendorAdressSlipt[0]
      }else{
        vendorAdrres = vendorAdressSlipt[1]
      }

      // Cargar datos de la subsidiaria del proveedor


      log.audit('id_log', id_log)
      const subsidiaryData = record.load({
        type: 'subsidiary',
        id: filterSubsidiary,
        isDynamic: true
      });

      const subsidiaryName = subsidiaryData.getValue('legalname');
      const subsidiaryNumberIva = subsidiaryData.getValue('federalidnumber');
      // const subsidiaryRepLegal = subsidiaryData.getValue('custrecord_ns_mf_legal_representative');
      // --- Versión con manejo de “representante legal no configurado”:
      const subsidiaryRepLegal = subsidiaryData.getValue('custrecord_ns_mtf_legal_representative');
      log.audit('subsidiaryRepLegal', subsidiaryRepLegal);

      let subsidiaryRepLegalName;
      let dnisubsidiaryRepLegal;

      try {
        if (!subsidiaryRepLegal) {
          // Si no hay valor en el campo, lanzamos un error para entrar directo al catch
          throw new Error('NO_REPRESENTANTE_CONFIGURADO');
        }
        const subsidiaryRepLegalData = search.lookupFields({
          type: 'employee',
          id: subsidiaryRepLegal,
          columns: ['firstname', 'lastname', 'custentity_ns_document_number'] //custentity_ns_num_doc
        });

        // Si encontró al empleado, asignamos los datos normalmente
        dnisubsidiaryRepLegal = subsidiaryRepLegalData.custentity_ns_document_number;
        if (!dnisubsidiaryRepLegal || String(dnisubsidiaryRepLegal).trim() === '') {
          dnisubsidiaryRepLegal = '00000';
        }
        subsidiaryRepLegalName = subsidiaryRepLegalData.firstname + ' ' + subsidiaryRepLegalData.lastname;
        log.audit('subsidiaryRepLegalData', subsidiaryRepLegalData);

      } catch (e) {

        // Ahora manejamos el caso de representante legal no configurado
        if (
          e.message === 'NO_REPRESENTANTE_CONFIGURADO' ||
          (e.name === 'SSS_MISSING_REQD_ARGUMENT' && e.message.includes('search.lookupFields'))
        ) {
          dnisubsidiaryRepLegal = '';
          subsidiaryRepLegalName = 'No se ha configurado el representante legal para esta subsidiaria';
          const rec = record.load({
            type: logRecordId,
            id: id_log,
            isDynamic: false
          });

          // Setea el campo de status con el mensaje de error
          rec.setValue({
            fieldId: 'custrecord_ns_status_log',
            value: 'ERROR: ' + e.message
          });

          // Guarda el record con el nuevo valor
          rec.save({
            enableSourcing: false,
            ignoreMandatoryFields: true
          });
          log.audit('Subsidiary Rep Legal', subsidiaryRepLegalName);
          return;
        } else {
          // Si es otro tipo de error, lo volvemos a lanzar para que el catch externo lo procese
          throw e;
        }
      }


      /*const subsidiaryRepLegal = subsidiaryData.getValue('custrecord_ns_mtf_legal_representative');
      log.audit('subsidiaryRepLegal', subsidiaryRepLegal)
      const subsidiaryRepLegalData = search.lookupFields({
        type: 'employee',
        id: subsidiaryRepLegal,
        columns: ['firstname', 'lastname', 'custentity_ns_num_doc']
      });
      const dnisubsidiaryRepLegal = subsidiaryRepLegalData.custentity_ns_num_doc
      const subsidiaryRepLegalName = subsidiaryRepLegalData.firstname + ' ' + subsidiaryRepLegalData.lastname*/
      //log.audit('subsidiaryRepLegalData', subsidiaryRepLegalData)
      const subsidiaryAdress = subsidiaryData.getValue('mainaddress_text');
      const addressLines = subsidiaryAdress.split('\r\n');

      log.audit('Datos subsidiaria', {
        subsidiaryName,
        subsidiaryNumberIva,
        subsidiaryRepLegal,
        addressLines
      });

      // Construcción del PDF con formato XML
      let pdf = `<pdf>
    <head>
    <style type="text/css">
    body {
      font - family: sans-serif;
      font-size: 12pt;
      color: #000;
      }
      .title {
        font - size: 14pt;
          text-align: center;
          font-weight: bold;
          }
          .subtitle {
            font - size: 13pt;
            text-align: center;
            font-weight: bold;
      }
          .center {
            text - align: center;
      }
      .right {
        text - align: right;
        }
          .bold {
            font - weight: bold;
      }
      .spacer {
        height: 50px;
        }
        .signature {
          margin - top: 50px;
          text-align: center;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            }
            td {
              vertical - align: top;
              padding: 4px;
              }
              </style>
      </head>
      <body>
      <table>
      <tr><td colspan="2"></td> </tr>
          <tr><td colspan="2"></td> </tr>
          <tr><td colspan="2"></td> </tr>
          <tr><td colspan="2"></td> </tr>
          <tr><td colspan="2"></td> </tr>
          <tr><td colspan="2"></td> </tr>
          <tr><td colspan="2"></td> </tr>
          <tr><td colspan="2" height="15"></td> </tr>
          <tr><td class="title" colspan="2" align="center"><b>CERTIFICADO DE RENTAS Y RETENCIONES A CUENTA DEL</b></td></tr>
          <tr><td class="subtitle" colspan="2" align="center"><b>IMPUESTO A LA RENTA SOBRE RENTAS DE CUARTA CATEGORIA</b></td></tr>
          <tr><td class="center" colspan="2" align="center"><b>(Artículo 45° del D.S. N° 122-94-EF, Reglamento de la Ley del IR)</b></td></tr>
          <tr class="spacer" style="color: #FFFFFF;"><td colspan="2">qweq</td></tr>
          <tr class="spacer" style="color: #FFFFFF;"><td colspan="2">qweq</td></tr>
          <tr><td class="center bold" colspan="2" align="center">EJERCICIO ${accountingperiodYear[2]}</td></tr>
          <tr class="spacer" style="color: #FFFFFF;"><td colspan="2">qweq</td></tr>
          <tr class="spacer" style="color: #FFFFFF;"><td colspan="2">qweq</td></tr>
          <tr><td colspan="2" class="right">${addressLines[1]}, 31 de Diciembre ${accountingperiodYear[2]}</td></tr>
          <tr class="spacer"><td colspan="2"></td></tr>
          <tr>
          <td colspan="2" align="center">
          ${subsidiaryName} con RUC ${subsidiaryNumberIva}, domiciliado en ${addressLines[0]}, debidamente representado por el Sr. ${subsidiaryRepLegalName} con DNI ${dnisubsidiaryRepLegal}
          </td>
          </tr>
          <tr class="spacer" style="color: #FFFFFF;"><td colspan="2">qweq</td></tr>
          <tr class="spacer" style="color: #FFFFFF;"><td colspan="2">qweq</td></tr>
          <tr><td class="center bold" colspan="2" align="center"><b>CERTIFICA</b></td></tr>
          <tr class="spacer"><td colspan="2"></td></tr>
          <tr>
          <td colspan="2">
          Que don(ña) <b>${vendorName}</b>, identificado con el <b>Nº RUC ${dniVandor}</b>, domiciliado en ${vendorAdrres} ha realizado en forma independiente el servicio o actividad de ${filterActivityAndService}
          en el presente ejercicio, percibiendo rentas brutas de acuerdo al siguiente detalle:
          </td>
          </tr>
          <tr class="spacer" style="color: #FFFFFF;"><td colspan="2">qweq</td></tr>
          <tr class="spacer" style="color: #FFFFFF;"><td colspan="2">qweq</td></tr>
          <tr>
            <td class="bold">Rentas sujetas a Retención: <b>${formattedGross}</b></td>
            </tr>
            <tr>
            <td colspan="2">
            Por tal motivo sobre el monto sujeto a retención se le ha retenido el impuesto a la cuarta categoría ascendente a: <b>${formattedTax}</b>
            </td>
            </tr>
            <tr class="spacer" style="color: #FFFFFF;"><td colspan="2">qweq</td></tr>
            <tr class="spacer" style="color: #FFFFFF;"><td colspan="2">qweq</td></tr>
            <tr class="spacer" style="color: #FFFFFF;"><td colspan="2">qweq</td></tr>
            <tr class="spacer" style="color: #FFFFFF;"><td colspan="2">qweq</td></tr>
            <tr><td class="signature" colspan="2">---------------------------------<br />Firma Representante Legal</td></tr>
            </table>
            </body>
            </pdf>`;

      // Renderizar el XML como PDF
      const ran = Math.floor(Math.random() * 39) + 10;
      const d = new Date();
      const hours = d.getHours();
      const na = d.getMinutes();
      const seconds = d.getSeconds();
      const idRandom = d.getHours() + d.getMinutes() + d.getSeconds() + ran;
      log.audit('datos id ', { d, hours, na, seconds, idRandom })
      const nameReportGenerated = 'IR' + subsidiaryNumberIva + '_' + dniVandor + accountingperiodYear[2] + '0000' + '_' + hours + na + seconds + idRandom + '.pdf';
      const pdfFile = render.xmlToPdf({ xmlString: pdf });

      // Guardar el archivo PDF en el File Cabinet
      pdfFile.folder = fileCabinetId; // Reemplaza con el ID de tu carpeta
      pdfFile.name = nameReportGenerated;
      const fileId = pdfFile.save();

      // Verificar que el archivo se haya creado correctamente
      const fileAux = file.load({ id: fileId });
      // Carga el registro una sola vez
      const rec = record.load({
        type: 'customrecord_ns_custrec_gen_logs', // ajusta aquí al tipo real de tu custom record
        id: id_log,
        isDynamic: false
      });

      // Setea los tres campos que antes actualizabas con submitFields
      rec.setValue({
        fieldId: 'custrecord_ns_status_log',
        value: 'Generated'
      });
      rec.setValue({
        fieldId: 'custrecord_ns_report_log',
        value: nameReportGenerated
      });
      rec.setValue({
        fieldId: 'custrecord_ns_file_cabinet_log',
        value: fileAux.url + '&_xd=T'
      });

      // Guarda todos los cambios de una sola vez
      const recordSave = rec.save();
      log.audit('Registo guardado: Id', recordSave)

      /*record.submitFields({
        type: logRecordId,
        id: id_log,
        values: {
          custrecord_ns_status_log: 'Generated'
        }
      });
      record.submitFields({
        type: logRecordId,
        id: id_log,
        values: {
          custrecord_ns_report_log: nameReportGenerated
        }
      });
      record.submitFields({
        type: logRecordId,
        id: id_log,
        values: {
          custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T'
        }
      });*/
      log.audit('fileAux', fileAux);
      log.audit('PDF creado y guardado', `Archivo ID: ${fileId} `);
    } catch (e) {
      // Carga el registro existente
      const rec = record.load({
        type: logRecordId,
        id: id_log,
        isDynamic: false
      });

      // Setea el campo de status con el mensaje de error
      rec.setValue({
        fieldId: 'custrecord_ns_status_log',
        value: 'ERROR: ' + e.message
      });

      // Guarda el record con el nuevo valor
      rec.save({
        enableSourcing: false,
        ignoreMandatoryFields: true
      });
      log.error("ERROR", e);
    }
  }

  return {
    execute: execute
  };
});
