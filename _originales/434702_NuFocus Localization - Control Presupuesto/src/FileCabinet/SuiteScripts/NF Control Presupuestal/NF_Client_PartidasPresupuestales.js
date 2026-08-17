/**
 *@NApiVersion 2.x
 *@NScriptType ClientScript
 */
define(['N/runtime', 'N/currentRecord', 'N/record', 'N/search'],

    function (runtime, currentRecord, record, search) {

        var mode = "";
        var userObj = runtime.getCurrentUser();
        var language = userObj.getPreference({
            name: "LANGUAGE"
        });
        var language = language.substring(0, 2);

        function pageInit(context) {
            console.log("pageinit", "pageinit");
            mode = context.mode;
            var currentRecord = context.currentRecord;
            try {
                if (mode == 'copy' || mode == 'create' || mode == 'transform') {
                    //alert('El modo es"'+mode+'" ');
                    currentRecord.setValue('custrecord_nf_ppto', '0');
                    currentRecord.setValue('custrecord_nf_disppto', '0');
                    currentRecord.setValue('custrecord_nf_ppto2', '');
                }
            } catch (err) {
                log.error("Error", "[ pageInit ] " + err);
            }
            return true;
        }


        function saveRecord(context) {
            try {

                var objRecord = context.currentRecord;
                var recordId = objRecord.id;

                if (mode != 'create' && mode != 'edit' && mode != 'copy') {
                    return true;
                }

                var vigente = objRecord.getValue({
                    fieldId: 'custrecord_nf_pptovigente1'
                });

                if (vigente == 'F' || vigente == false) {
                    return true;
                }

                var subsidiaria = objRecord.getValue({
                    fieldId: 'custrecord_nf_subsi'
                });
                var periodo = objRecord.getValue({
                    fieldId: 'custrecord_nf_periodoppto'
                });
                var cuenta = objRecord.getValue({
                    fieldId: 'custrecord_nf_pptocta'
                });
                var clase = objRecord.getValue({
                    fieldId: 'custrecord_nf_clase'
                });
                var departamento = objRecord.getValue({
                    fieldId: 'custrecord_nf_departamento'
                });
                var ubicacion = objRecord.getValue({
                    fieldId: 'custrecord_nf_ubicacion'
                });
                var nombrePpto = objRecord.getValue({
                    fieldId: 'custrecord_nf_nombreppto'
                });

                var filtros = new Array();
                filtros[0] = search.createFilter({
                    name: 'isinactive',
                    operator: 'is',
                    values: ['F']
                });
                filtros[1] = search.createFilter({
                    name: 'custrecord_nf_pptovigente1',
                    operator: 'is',
                    values: ['T']
                });
                filtros[2] = search.createFilter({
                    name: 'custrecord_nf_subsi',
                    operator: 'anyof',
                    values: [subsidiaria]
                });
                filtros[3] = search.createFilter({
                    name: 'custrecord_nf_periodoppto',
                    operator: 'anyof',
                    values: [periodo]
                });
                filtros[4] = search.createFilter({
                    name: 'custrecord_nf_pptocta',
                    operator: 'anyof',
                    values: [cuenta]
                });
                if (clase != '' && clase != null) {
                    filtros[5] = search.createFilter({
                        name: 'custrecord_nf_clase',
                        operator: 'anyof',
                        values: [clase]
                    });
                } else {
                    filtros[5] = search.createFilter({
                        name: 'custrecord_nf_clase',
                        operator: 'anyof',
                        values: ['@NONE@']
                    });
                }
                if (departamento != '' && departamento != null) {
                    filtros[6] = search.createFilter({
                        name: 'custrecord_nf_departamento',
                        operator: 'anyof',
                        values: [departamento]
                    });
                } else {
                    filtros[6] = search.createFilter({
                        name: 'custrecord_nf_departamento',
                        operator: 'anyof',
                        values: ['@NONE@']
                    });
                }
                if (ubicacion != '' && ubicacion != null) {
                    filtros[7] = search.createFilter({
                        name: 'custrecord_nf_ubicacion',
                        operator: 'anyof',
                        values: [ubicacion]
                    });
                } else {
                    filtros[7] = search.createFilter({
                        name: 'custrecord_nf_ubicacion',
                        operator: 'anyof',
                        values: ['@NONE@']
                    });
                }
                if (nombrePpto != '' && nombrePpto != null) {
                    filtros[8] = search.createFilter({
                        name: 'custrecord_ns_enlace_nf',
                        operator: 'anyof',
                        values: [nombrePpto]
                    });
                } else {
                    filtros[8] = search.createFilter({
                        name: 'custrecord_ns_enlace_nf',
                        operator: 'anyof',
                        values: ['@NONE@']
                    });
                }
                if (mode == 'edit') {
                    filtros[9] = search.createFilter({
                        name: 'internalid',
                        operator: 'noneof',
                        values: [recordId]
                    });
                }

                // Busqueda de NF - Partidas presupuestales
                var searchPartidas = search.create({
                    type: 'customrecord_nf_ppto',
                    filters: filtros,
                    columns: ['internalid']
                });
                var resultSearchPartidas = searchPartidas.run().getRange({
                    start: 0,
                    end: 10
                });
                
                if (resultSearchPartidas.length > 0) {
                    if (language == 'es') {
                        alert('Ya existe un presupuesto vigente para esta partida.');
                    } else {
                        alert('There is already an active budget for this departure.');
                    }
                    return false;
                }

            } catch (e) {
                log.error('NS - saveRecord', e);
            }
            return true;
        }

        return {
            pageInit: pageInit,
            saveRecord: saveRecord
        }


    });
