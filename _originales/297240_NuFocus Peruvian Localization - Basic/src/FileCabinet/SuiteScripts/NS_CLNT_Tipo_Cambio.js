/**
 *@NApiVersion 2.1
 *@NScriptType ClientScript
 *@NModuleScope Public
 */
define(['N/record', 'N/search', 'N/ui/dialog', 'N/log', 'N/format','N/currentRecord','./NS.Automatizacion.Entidades/api/NS_Library_Main.Api.js'],
    function (record, search, dialog, log, format, currentRecord,MigoApi) {
  		var edit = false;
  		var resultSet = false, current, apiValues
  		var optionsEdit = {
                        title: 'CONFIRMACION:',
                        message: '<div style="color:black;"><b>' +
                            'Los cambios realizados no son retroactivos, este cambio tendrá impacto en las transacciones futuras. ¿Estás de acuerdo en proceder?' +
                            '</b></div>',
                        buttons: [
                            {label: 'Aceptar', value: 1},
                            {label: 'Cancelar', value: 2},
                        ]
                  };
  		var fecha;
  		var FORMAT = format;
        function pageInit(context) {
          var currentRecord = context.currentRecord;
           var field = currentRecord.getField({
            fieldId: 'custrecord_ns_tc_fecha'
        	});
           var fechaact = currentRecord.getValue('custrecord_ns_tc_fecha');
             fecha = FormatoYYYYMMDD(fechaact);
          if (context.mode !== 'create'){
            field.isDisabled = true;
            return edit = true;
          }
        }

        function saveRecord(context) {
          try {
            var currentRecord = context.currentRecord;
            var date = currentRecord.getText('custrecord_ns_tc_fecha');
            if(edit){
                dialog.create(optionsEdit).then(success).catch(failure)
                return resultSet
                }
            if (validateDate(date)) {
                dialog.alert({
                    title: 'Duplicidad',
                    message: 'La fecha indicada ya existe y no puede duplicarse.'
                });
                return false;
            }else{
              return true;
              }
            }
            catch (e) {
              log.error('NS - Error - ValidateDate', e);
            }
        }
        function validateDate(fecha) {
            try {
              if (fecha != null && fecha != ''){
                var RecordTC = search.create({
              		type: 'customrecord_ns_tipo_cambio',
              		//columns: ['internalid','custrecord_ns_tc_fecha'],
              		columns: ['internalid','custrecord_ns_tc_venta','custrecord_ns_tc_compra'],
              		filters: ["formulatext: TO_CHAR({custrecord_ns_tc_fecha})", "is", fecha]
            	});
				var resultsearchDate = RecordTC.run().getRange(0, 100);
            	log.error ("resultsearchDate", resultsearchDate);
           		if (resultsearchDate != '' && resultsearchDate != null && resultsearchDate.length > 0) {
                  return true;
            		} else{
                        return false;
                    }
              }
            } catch (e) {
              log.error('NS - Error - ValidateDate', e);
            }
        }
  		function success(result) {
            if (result == 1) {
              resultSet = true;
              getNLMultiButtonByName('multibutton_submitter').onMainButtonClick(this);
              return resultSet;
            }else{
              window.history.back();
              return false;
            }
        }

		function successOnrequest(result) {
            if (result == 1) {
              current = currentRecord.get();
              var ObjID = current.id;
              record.submitFields({
                                type: 'customrecord_ns_tipo_cambio',
                  				id: ObjID,
                                values: {
                                   	custrecord_ns_tc_compra: apiValues.precio_compra,
                                    custrecord_ns_tc_venta: apiValues.precio_venta,
                                },
                                options: {
                                    enableSourcing: false,
                                    ignoreMandatoryFields : true
                                }
                            });
              location.reload();
            }else{
              window.history.back();
              return false;
            }
        }


  		function failure(reason) {
            log.debug({
                title: 'Error en editar',
                details: 'Razon: ' + reason
            });
        }

  		function ActualizaTC(){
          
           try {

                var fechaMigo;
                current = currentRecord.get();

                var portal = current.getValue('custpage_portal');

                var ObjID = current.id;
                var RecordTC = search.lookupFields({
                    type: 'customrecord_ns_tipo_cambio',
                    id: ObjID,
                    columns: ['custrecord_ns_tc_fecha']
                });
                var fechaact = RecordTC.custrecord_ns_tc_fecha;
                fechaMigo = FormatoDDMMYYYY(fechaact);
                //const rango = {start:fecha, end:fecha};
                const rango = { date: fechaMigo };
                console.log('rango', rango);
                if (!portal) {
                    MigoApiServices = MigoApi.open();
                    apiValues = MigoApiServices.tipoCambio(rango);
                } else {
                    MigoApiServices = MigoApi.open('v2');
                    if (portal == 1) {
                        apiValues = MigoApiServices.tipoCambioSunat(rango);
                    }

                    if (portal == 2) {
                        apiValues = MigoApiServices.tipoCambioSbs(rango);
                    }

                }
                console.log('apiValues', apiValues);

                var optionsActualizarTC = {
                    title: 'CONFIRMACION:',
                    message: '<div style="color:black;"><b>' +
                        'El TC para el día ' + apiValues.fecha + ' es el siguiente:' + '<br/>' +
                        'Compra: ' + apiValues.precio_compra + '<br/>' +
                        'Venta: ' + apiValues.precio_venta + '<br/>' +
                        'Los cambios realizados no son retroactivos, este cambio tendrá impacto en las transacciones futuras. ¿Estás seguro de sobreescribir la información en el registro?' +
                        '</b></div>',
                    buttons: [
                        { label: 'Sobrescribir', value: 1 },
                        { label: 'Cancelar', value: 2 },
                    ]
                };
                dialog.create(optionsActualizarTC).then(successOnrequest).catch(failure);
            } catch (e) {
                dialog.alert({
                    title: 'NS - Error',
                    message: e
                });
                log.error('NS - Error - MigoApiServices', e);
            } 
          
          	/*try{
              var fechaMigo;
              MigoApiServices = MigoApi.open();
              current = currentRecord.get();
              var ObjID = current.id;
              var RecordTC = search.lookupFields({
              		type: 'customrecord_ns_tipo_cambio',
                    id: ObjID,
              		columns: ['custrecord_ns_tc_fecha']
            	});
              var fechaact = RecordTC.custrecord_ns_tc_fecha;
              fechaMigo = FormatoDDMMYYYY(fechaact);
              //const rango = {start:fecha, end:fecha};
              const rango = {date:fechaMigo};
              console.log('rango',rango);
           	  apiValues = MigoApiServices.tipoCambio(rango);
              console.log('apiValues',apiValues);
              var optionsActualizarTC = {
                        title: 'CONFIRMACION:',
                        message: '<div style="color:black;"><b>' +
                			'El TC para el día '+apiValues.fecha+ ' es el siguiente:'+'<br/>'+
                			'Compra: '+apiValues.precio_compra+'<br/>'+
                			'Venta: '+apiValues.precio_venta+'<br/>'+
                            'Los cambios realizados no son retroactivos, este cambio tendrá impacto en las transacciones futuras. ¿Estás seguro de sobreescribir la información en el registro?' +
                            '</b></div>',
                        buttons: [
                            {label: 'Sobrescribir', value: 1},
                            {label: 'Cancelar', value: 2},
                        ]
                  };
           	dialog.create(optionsActualizarTC).then(successOnrequest).catch(failure);
          	}catch (e) {
              dialog.alert({
                    title: 'NS - Error',
                    message: e
                });
             log.error('NS - Error - MigoApiServices', e);
            }*/
        }
		function FormatoYYYYMMDD(fecha) {
    // log.error('fecha',fecha == '');
    if (fecha == '' || fecha == null) {
        return fecha;
    }
    var f = FORMAT.parse({
        value: fecha,
        type: FORMAT.Type.DATE
    });
    var d = f.getDate();
    var m = f.getMonth() + 1;
    var y = f.getFullYear();
    m = m + '';
    if (m.length == 1) {
        m = '0' + m;
    }
    d = d + '';
    if (d.length == 1) {
        d = '0' + d;
    }

    var fechaOrden = y + '-' + m + '-' + d;
    return fechaOrden;
}
      function FormatoDDMMYYYY(fecha) {
    // log.error('fecha',fecha == '');
    if (fecha == '' || fecha == null) {
        return fecha;
    }
    var f = FORMAT.parse({
        value: fecha,
        type: FORMAT.Type.DATE
    });
    var d = f.getDate();
    var m = f.getMonth() + 1;
    var y = f.getFullYear();
    m = m + '';
    if (m.length == 1) {
        m = '0' + m;
    }
    d = d + '';
    if (d.length == 1) {
        d = '0' + d;
    }

    var fechaOrden = d + '-' + m + '-' + y;
    return fechaOrden;
}
        return {
            pageInit: pageInit,
            ActualizaTC: ActualizaTC,
            saveRecord: saveRecord
        }
    });
