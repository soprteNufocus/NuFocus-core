/**
 * @NApiVersion 2.1
 * @NModuleScope Public
 */

define([
  'N'
],

  function (
    N
  ) {

    const language = {
      'es': 2,
      'en': 1
    }

    const data = [
      [
        'confirm_detraction',
        'An "Factura" with Detraction is being recorded.\nDo you want continue?',
        'Se esta registrando una Factura con Detraccion.\n¿Desea Continuar?'
      ],
      [
        'no_confirm_detraction',
        'An "Factura" without Detraction is being recorded.\nDo you want continue?',
        'Se esta registrando una Factura sin Detraccion.\n¿Desea Continuar?'
      ],
      [
        'confirm_ret_no_doc',
        'An "Comprobante no Domiciliado" with Withholding is being recorded.\nDo you want continue?',
        'Se esta registrando una Comprobante no Domiciliado con Retencion.\n¿Desea Continuar?'
      ],
      [
        'no_confirm_ret_no_doc',
        'An "Comprobante no Domiciliado" without Detraction is being recorded.\nDo you want continue?',
        'Se esta registrando una Comprobante no Domiciliado sin Retencion.\n¿Desea Continuar?'
      ],
      [
        'no_doc_detraction',
        'The detraction only applies to "Factura".\nDo you want continue?',
        'La detracción solo se aplica a Facturas.\n¿Desea Continuar?'
      ],
      [
        'have_ren_4ta_less',
        'The "Recibo por Honorario" is less than the minimun amount to calculate withholding.\nDo you want continue?',
        'El "Recibo por Honorario" es menor al monto minimo para calcular retención.\n¿Desea Continuar?'
      ],
      [
        'no_have_ren_4ta_greather',
        'The "Recibo por Honorario" is greather than the minimun amount .\nDo you want continue without withholding?',
        'El "Recibo por Honorario" es mayor al monto minimo.\n¿Desea Continuar sin la Retención?'
      ],
      [
        'expense_have_wht',
        'The Expense Report have affected lines to Detraction and/or Withholding and the calcule will be made.',
        'El Informe de Gasto tiene lineas afectas a Detracción y/o Retención y se realizara el calculo correspondiente.'
      ]
    ]

    class Dao {

      constructor() {

        let userLanguage = N.runtime.getCurrentUser().getPreference('language').substring(0, 2);

        let position = language[userLanguage] ? language[userLanguage] : language["en"];

        let daoData = {};

        data.forEach(line => {

          let key = line[0];
          let value = line[position];

          daoData[key] = value;
        });
        this.data = daoData;
      }

      get(key) {
        return this.data[key] ? this.data[key] : 'undefined';
      }

    }


    return Dao;


  });
