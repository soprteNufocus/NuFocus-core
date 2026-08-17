/**
 *@NApiVersion 2.x
 *@NScriptType UserEventScript
 *@param {Object} context
 */
 define(['N/record', 'N/log', 'N/ui/serverWidget', 'N/task', 'N/search', 'N/ui/dialog'],
 function(record, log, serverWidget, task, search, dialog) {


     function beforeLoad(context) {

      var formContext = context.form;	
      
      if (context.type === context.UserEventType.VIEW) {

        formContext.removeButton('edit')

       var currentRecordObj = context.newRecord;

       //OBTENER PARAMETROS REQUERIDOS
       var anioSelValue=currentRecordObj.getValue({
        fieldId: 'custrecord_ns_pe_anio'
      });
      
      //texto del año seleccionado
      var anioSelText=currentRecordObj.getText({
        fieldId: 'custrecord_ns_pe_anio'
      });
  
      //subsidiaria TEXT
      var subsidiary=currentRecordObj.getText({
        fieldId: 'custrecord_ns_subsidiary'
      });
  
      //SUBSIDIARIA VALUE
      var subsidiaryValue=currentRecordObj.getValue({
        fieldId: 'custrecord_ns_subsidiary'
      })

      // Obtén el valor del campo de estado
      var estadoValue = currentRecordObj.getValue({
        fieldId: 'custrecord_ns_pe_estado'
    });
    
    //CONSTANTES PARA EL ESTADO DEL PROCESO
    const estado_pendiente=1;
    const estado_procesando=2;
    const estado_finalizado=3;
    const estado_error=4;

    // Ocultar el campo de estado original
    formContext.getField({
      id: 'custrecord_ns_pe_estado'
  }).updateDisplayType({
      displayType: serverWidget.FieldDisplayType.HIDDEN
  });

    // Obtén el valor del campo de estado
    var estadoValue = currentRecordObj.getValue({
      fieldId: 'custrecord_ns_pe_estado'
  });

  //Obtener el texto del estado
  var estadoText = currentRecordObj.getText({
    fieldId: 'custrecord_ns_pe_estado'
});

  // Define el mapa de colores según el valor del campo de estado
  var colorMap = {
      '1': '#008000', // Verde para estado pendiente
      '2': '#FFA500', // Naranja para estado procesando
      '3': '#0000FF', // Azul para estado finalizado
      '4': '#FF0000'  // Rojo para estado error


  };

  // Obtén el valor de color del mapa
  var color = colorMap[estadoValue] || '#000000'; // Negro como valor predeterminado

  var inlineHtmlTitle = formContext.addField({
    id: 'custpage_custom_label_title',
    type: serverWidget.FieldType.INLINEHTML,
    label: 'Estado'
});

  // Agregar el campo de tipo Inline HTML
    var inlineHtmlField = formContext.addField({
        id: 'custpage_custom_label',
        type: serverWidget.FieldType.INLINEHTML,
        label: 'ESTADO'
    });

    // Obtén el valor de color del mapa
    var color = colorMap[estadoValue] || '#000000'; // Negro como valor predeterminado

    // Define los estilos para el título y el valor
    var titleStyle = 'font-weight: normal; font-size: 12px!important;color:#6f6f6f!importante;text-transform:uppercase'; // Personaliza los estilos según tus preferencias
    var valueStyle = 'color: ' + color + '; font-size: 12px;text-transform:uppercase'; // Personaliza los estilos según tus preferencias

    // Define el contenido HTML para el título y el valor
    var titleHtmlContent = '<span style="' + titleStyle + '">Estado: </span>';
    var valueHtmlContent = '<span style="' + valueStyle + '">' + estadoText + '</span>';


    // Define el contenido HTML con el color deseado
    //var titleHtmlContent = '<span style="font-weight: bold;">Estado: </span>';
    //var htmlContent = '<span style="color: ' + color + ';">' + estadoText + '</span>';
    inlineHtmlTitle.defaultValue = titleHtmlContent;
    inlineHtmlField.defaultValue = valueHtmlContent;

    

    //log.debug('Estado: ' + estadoValue + ' - color: ' + color );

    //AGREGAR BOTONES PERSONALIZADOS AL FORM (SOLO SI EL ESTADO ES PENDIENTE O ERROR)
    //if (estadoValue==estado_pendiente || estadoValue==estado_error || estado_procesando )
    if (estadoValue==estado_pendiente || estadoValue==estado_error || estadoValue==estado_finalizado)
    {
      
          var isButtonAdded = false;
          //if (!isButtonAdded) {
            var btnProcesar= formContext.addButton({
                        id : 'custpage_btnProcesaCan',
                        label : 'Procesar',
                          functionName: 'procesarSecuencia(' + anioSelText + ', ' + anioSelValue + ', ' + subsidiaryValue + ')',
                        
                    });
       
              
            var btnReset= formContext.addButton({
                      id : 'custpage_btnResetCan',
                      label : 'Revertir',
                      functionName: 'resetSecuencia(' + anioSelText + ', ' + anioSelValue + ', ' + subsidiaryValue + ')',
                  });
                }
       
        var reloadButton = formContext.addButton({
          id: 'custpage_reload_button',
          label: 'Actualizar',
          functionName: 'reloadPage'
        });
                 
        //isButtonAdded=true;
        

        formContext.clientScriptModulePath = './NS CloseYear/NS_Client_CC_Validacion_AS_Cancelacion.js';

      }

     }

    
     function validarFeature(subsidiary, idFeature) {

         try {
     
           if (subsidiary == null || subsidiary == '')
             return false;
             
           var filtros = new Array();
           filtros[0] = search.createFilter({
             name: 'isinactive',
             operator: 'is',
             values: ['F']
           });
           filtros[1] = search.createFilter({
             name: 'internalid',
             operator: 'is',
             values: idFeature
           });
           filtros[2] = search.createFilter({
             name: 'custrecord_ns_feature_subsidiary',
             operator: 'anyof',
             values: subsidiary
           });
           var searchFeatures = search.create({
             type: "customrecord_ns_features",
             filters: filtros,
             columns: ['internalid']
           });
           resultSearchFeatures = searchFeatures.run().getRange({
             start: 0,
             end: 10
           });
           if (resultSearchFeatures.length != null && resultSearchFeatures.length > 0) {
             return true;
           }
     
         } catch (e) {
           log.error('NS - Error - validarFeature', e);
         }
     
         return false;
     }

      
     return {
       //confirmAndProcess: confirmAndProcess,
         beforeLoad: beforeLoad
         
     };
 });