/**
 *@NApiVersion 2.1
 *@NScriptType ClientScript
 */
define(['N/search', 'N/log'], function (search, log) {


    function fieldChanged(context) {
        var objRecord = context.currentRecord;

        log.debug({ title: 'Record Type', details: objRecord.type });
        log.debug({ title: 'Field Changed', details: context.fieldId });

        if (objRecord.type == 'salesorder' || objRecord.type == 'invoice') {

            if (context.fieldId == 'entity' || context.fieldId == 'custbody_ns_ei_op_type') {

                var entity = objRecord.getValue({ fieldId: 'entity' });
                var opeId = objRecord.getValue({ fieldId: 'custbody_ns_ei_op_type' });

                log.debug({ title: 'Cliente', details: entity });
                log.debug({ title: 'Tipo Operación ID', details: opeId });

                if (!entity || !opeId) {
                    log.debug({ title: 'Validación', details: 'No se ejecuta porque falta cliente o tipo operación' });
                    return;
                }

                // ===== Validar Exportación (cod_fact inicia con 02) =====
                var opeLookup = search.lookupFields({
                    type: 'customrecord_ns_pe_tipo_fact',
                    id: opeId,
                    columns: ['custrecord_ns_cod_fact']
                });

                var codFact = String(opeLookup.custrecord_ns_cod_fact || '');
                log.debug({ title: 'Código Facturación (custrecord_ns_cod_fact)', details: codFact });

                var esExportacion = codFact.substring(0, 2) === '02';
                log.debug({ title: '¿Es Exportación?', details: esExportacion });

                if (esExportacion) {

                    var custLookup = search.lookupFields({
                        type: search.Type.CUSTOMER,
                        id: entity,
                        columns: ['custentity_ns_pe_ei_country']
                    });

                    var country = custLookup.custentity_ns_pe_ei_country;
                    log.debug({ title: 'País Cliente Lookup (custentity_ns_pe_ei_country)', details: JSON.stringify(country) });

                    if (country && country.length) {

                        log.debug({ title: 'Set País Exportación', details: 'Seteando custbody_ns_ei_export_coun = ' + country[0].value });

                        objRecord.setValue({
                            fieldId: 'custbody_ns_ei_export_coun',
                            value: country[0].value,
                            ignoreFieldChange: true
                        });

                    } else {
                        log.debug({ title: 'País Exportación', details: 'El cliente no tiene país de exportación configurado' });
                    }

                } else {
                    log.debug({ title: 'Exportación', details: 'No es exportación, no se setea país' });
                }
            }
        }
    }


    return {

        fieldChanged: fieldChanged
    }
});
